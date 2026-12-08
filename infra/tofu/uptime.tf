# ── Uptime checks: a small function looks at the three public addresses every 5 minutes and records 1 (answered) or 0 (did not) as a CloudWatch metric;
# an alarm per address mails the alert address (monitoring.tf: the SNS topic) when it has not answered twice in a row. All in Sydney (other regions are refused on this account).
# If the function itself stops running, "no data" counts as down, so silence is also an alert.
locals {
  uptime_targets = {
    site = "https://${local.site}/"
    app  = "https://app.${local.site}/"
    api  = "https://api.${local.site}/health"
  }
}

data "archive_file" "uptime" {
  type        = "zip"
  output_path = "${path.module}/.uptime.zip"
  source {
    filename = "check.py"
    content  = <<-PY
      import json, os, time, urllib.request, urllib.error, boto3

      cw = boto3.client("cloudwatch")
      TARGETS = json.loads(os.environ["TARGETS"])


      def look(url):
          t0 = time.time()
          try:
              req = urllib.request.Request(url, headers={"User-Agent": "SlidesDone-uptime-check"})
              with urllib.request.urlopen(req, timeout=10) as r:
                  ok = 200 <= r.status < 400
          except urllib.error.HTTPError as e:
              ok = 200 <= e.code < 400
          except Exception:
              ok = False
          return (1 if ok else 0), round((time.time() - t0) * 1000)


      def handler(event, context):
          data = []
          for name, url in TARGETS.items():
              up, ms = look(url)
              if not up:  # one more try 5 seconds later: a single dropped packet is not an outage
                  time.sleep(5)
                  up, ms = look(url)
              data.append({"MetricName": "SiteUp", "Dimensions": [{"Name": "Site", "Value": name}], "Value": up, "Unit": "Count"})
              data.append({"MetricName": "ResponseMs", "Dimensions": [{"Name": "Site", "Value": name}], "Value": ms, "Unit": "Milliseconds"})
          cw.put_metric_data(Namespace="SlidesDone/Uptime", MetricData=data)
          return {"checked": list(TARGETS)}
    PY
  }
}

resource "aws_iam_role" "uptime" {
  name_prefix = "${local.prefix}-uptime-"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "lambda.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}
resource "aws_iam_role_policy_attachment" "uptime_logs" {
  role       = aws_iam_role.uptime.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}
resource "aws_iam_role_policy" "uptime_metrics" {
  role = aws_iam_role.uptime.id
  name = "put-uptime-metrics"
  policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Action = ["cloudwatch:PutMetricData"], Resource = "*", Condition = { StringEquals = { "cloudwatch:namespace" = "SlidesDone/Uptime" } } }]
  })
}

resource "aws_lambda_function" "uptime" {
  function_name    = "${local.prefix}-uptime-check"
  role             = aws_iam_role.uptime.arn
  runtime          = "python3.12"
  handler          = "check.handler"
  filename         = data.archive_file.uptime.output_path
  source_code_hash = data.archive_file.uptime.output_base64sha256
  timeout          = 60
  memory_size      = 128
  environment { variables = { TARGETS = jsonencode(local.uptime_targets) } }
  tags = { Name = "${local.prefix}-uptime-check" }
}

resource "aws_cloudwatch_event_rule" "uptime" {
  name                = "${local.prefix}-uptime-every-5-min"
  schedule_expression = "rate(5 minutes)"
}
resource "aws_cloudwatch_event_target" "uptime" {
  rule = aws_cloudwatch_event_rule.uptime.name
  arn  = aws_lambda_function.uptime.arn
}
resource "aws_lambda_permission" "uptime" {
  statement_id  = "AllowEventBridge"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.uptime.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.uptime.arn
}

resource "aws_cloudwatch_metric_alarm" "site_down" {
  for_each            = local.uptime_targets
  alarm_name          = "${local.prefix}-${each.key}-down"
  alarm_description   = "${each.value} did not answer twice in a row (checked every 5 minutes)"
  namespace           = "SlidesDone/Uptime"
  metric_name         = "SiteUp"
  dimensions          = { Site = each.key }
  statistic           = "Minimum"
  period              = 300
  evaluation_periods  = 2
  datapoints_to_alarm = 2
  comparison_operator = "LessThanThreshold"
  threshold           = 1
  treat_missing_data  = "breaching" # no data = the checker itself stopped = treat as down
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]
  tags                = { Name = "${local.prefix}-${each.key}-down" }
}
