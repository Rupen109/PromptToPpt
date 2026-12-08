# ── Monitoring: e-mail alerts when the server or a website address stops answering.
# Everything lives in Sydney (an organisation policy on this AWS account denies other regions). The three website addresses are checked by a small function (uptime.tf).
# The e-mail subscription must be confirmed once: AWS mails a "Confirm subscription" link to alert_email after the apply.

variable "alert_email" {
  description = "Where the monitoring alerts are mailed"
  type        = string
  default     = "rupenbhimani109@gmail.com"
}

locals {
  # name -> [host, path]; the three public addresses of the live site
  health_targets = {
    site = { host = local.site, path = "/" }
    app  = { host = "app.${local.site}", path = "/" }
    api  = { host = "api.${local.site}", path = "/health" }
  }
}

# ── Sydney: the server itself
resource "aws_sns_topic" "alerts" {
  name = "slidesdone-alerts"
  tags = { Name = "${local.prefix}-alerts" }
}
resource "aws_sns_topic_subscription" "alerts_email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

# Either check (instance = the OS is not answering; system = the AWS host is broken) failing for 2 of 2 one-minute periods.
resource "aws_cloudwatch_metric_alarm" "status_check" {
  alarm_name          = "${local.prefix}-server-status-check-failed"
  alarm_description   = "The server failed its EC2 status check (instance or system) 2 minutes in a row"
  namespace           = "AWS/EC2"
  metric_name         = "StatusCheckFailed"
  dimensions          = { InstanceId = aws_instance.server.id }
  statistic           = "Maximum"
  period              = 60
  evaluation_periods  = 2
  datapoints_to_alarm = 2
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = 1
  treat_missing_data  = "missing"
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]
  tags                = { Name = "${local.prefix}-server-status-check-failed" }
}

# A broken AWS host (system check): AWS moves the same instance (same disk, same IP) to healthy hardware. This does not touch a healthy server and is not a reboot of a working one.
resource "aws_cloudwatch_metric_alarm" "system_recover" {
  alarm_name          = "${local.prefix}-server-auto-recover"
  alarm_description   = "System status check failed 2 minutes in a row: mail the owner and let AWS auto-recover the instance onto healthy hardware"
  namespace           = "AWS/EC2"
  metric_name         = "StatusCheckFailed_System"
  dimensions          = { InstanceId = aws_instance.server.id }
  statistic           = "Maximum"
  period              = 60
  evaluation_periods  = 2
  datapoints_to_alarm = 2
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = 1
  treat_missing_data  = "missing"
  alarm_actions       = [aws_sns_topic.alerts.arn, "arn:aws:automate:${var.region}:ec2:recover"]
  ok_actions          = [aws_sns_topic.alerts.arn]
  tags                = { Name = "${local.prefix}-server-auto-recover" }
}

resource "aws_cloudwatch_metric_alarm" "cpu_high" {
  alarm_name          = "${local.prefix}-server-cpu-high"
  alarm_description   = "CPU above 90 percent for 15 minutes (3 x 5 minutes)"
  namespace           = "AWS/EC2"
  metric_name         = "CPUUtilization"
  dimensions          = { InstanceId = aws_instance.server.id }
  statistic           = "Average"
  period              = 300
  evaluation_periods  = 3
  datapoints_to_alarm = 3
  comparison_operator = "GreaterThanThreshold"
  threshold           = 90
  treat_missing_data  = "missing"
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]
  tags                = { Name = "${local.prefix}-server-cpu-high" }
}
