# ── Backups beyond the nightly dump on the same server:
#   (a) a daily EBS snapshot of the server's disk (Amazon Data Lifecycle Manager), 7 daily + 4 weekly kept
#   (b) the assets bucket is versioned, so an overwritten or deleted dump or picture can be brought back for 30 days (the lifecycle rules are in storage.tf)
# (A copy in another region was tried and is refused by an organisation policy on this account.)
# Nothing here touches the server, its user data or what the backup script does.

# ── (a) EBS snapshots
# DLM finds volumes by tag. The tag is added to the existing root volume as its own resource, so the instance resource is not changed (no replace, no restart).
resource "aws_ec2_tag" "root_volume_snapshot" {
  resource_id = aws_instance.server.root_block_device[0].volume_id
  key         = "SnapshotPolicy"
  value       = "${local.prefix}-daily"
}

resource "aws_iam_role" "dlm" {
  name_prefix = "${local.prefix}-dlm-"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "dlm.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}
resource "aws_iam_role_policy_attachment" "dlm" {
  role       = aws_iam_role.dlm.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSDataLifecycleManagerServiceRole"
}

resource "aws_dlm_lifecycle_policy" "server_disk" {
  description        = "SlidesDone ${var.env} server disk - daily snapshots keep 7 - weekly snapshots keep 4"
  execution_role_arn = aws_iam_role.dlm.arn
  state              = "ENABLED"
  tags               = { Name = "${local.prefix}-server-disk" }

  policy_details {
    resource_types = ["VOLUME"]
    target_tags    = { SnapshotPolicy = "${local.prefix}-daily" }

    schedule {
      name = "daily"
      create_rule {
        interval      = 24
        interval_unit = "HOURS"
        times         = ["21:00"] # UTC = 02:30 India time, quiet hours
      }
      retain_rule { count = 7 }
      copy_tags = true
      tags_to_add = {
        SnapshotCreator = "dlm"
        Schedule        = "daily"
      }
    }
    schedule {
      name = "weekly"
      create_rule {
        cron_expression = "cron(30 21 ? * SUN *)" # Sundays 21:30 UTC
      }
      retain_rule { count = 4 }
      copy_tags = true
      tags_to_add = {
        SnapshotCreator = "dlm"
        Schedule        = "weekly"
      }
    }
  }
}

# ── (b) versioning of the assets bucket (the old versions expire after 30 days: storage.tf)
resource "aws_s3_bucket_versioning" "assets" {
  bucket = aws_s3_bucket.assets.id
  versioning_configuration { status = "Enabled" }
}
