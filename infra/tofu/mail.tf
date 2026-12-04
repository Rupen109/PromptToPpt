# Receiving: Zoho Mail (India data centre, zoho.in) since 2026-12-04: hello@ (with support@, team@, billing@, business@ as aliases) and rupen@ are Zoho mailboxes.
# (Before: ImprovMX forwarding to Gmail.)
resource "aws_route53_record" "mx" {
  zone_id = aws_route53_zone.main.zone_id
  name    = var.domain
  type    = "MX"
  ttl     = 300
  records = ["10 mx.zoho.in", "20 mx2.zoho.in", "50 mx3.zoho.in"]
}
# The apex TXT record set. Route 53 keeps every TXT value of one name in ONE record set, so all apex TXT values live here.
#   SPF: who may send as @slidesdone.app: Zoho (people's mailboxes) and Brevo (the app's own mail). ONE value: editing it by hand in Route 53 replaces the whole set,
#   which once wiped the two verification values below.
#   google-site-verification: proves ownership of the domain to Google Search Console (domain property). Removing it un-verifies the site.
#   brevo-code: proves ownership to Brevo (the app's own mail is sent through it). It was added by hand in Route 53; without it here, an apply would remove it.
resource "aws_route53_record" "spf" {
  zone_id = aws_route53_zone.main.zone_id
  name    = var.domain
  type    = "TXT"
  ttl     = 300
  records = [
    "v=spf1 include:zoho.in include:spf.brevo.com ~all",
    "google-site-verification=_6OcL66spK7Ip3tVENon2PVhFV9m46FOkEV-17sBpCU",
    "brevo-code:a26629704ac66cb0479baf0cb31672ce",
  ]
}
resource "aws_route53_record" "dmarc" {
  zone_id = aws_route53_zone.main.zone_id
  name    = "_dmarc.${var.domain}"
  type    = "TXT"
  ttl     = 300
  records = ["v=DMARC1; p=none; rua=mailto:${var.dmarc_report_to}; fo=1"]
}
# Brevo's own verification and signature records are added from its dashboard values (see extra_dns_records).
resource "aws_route53_record" "extra" {
  for_each = var.extra_dns_records
  zone_id  = aws_route53_zone.main.zone_id
  name     = each.value.name == "" ? var.domain : "${each.value.name}.${var.domain}"
  type     = each.value.type
  ttl      = 300
  records  = each.value.records
}

# Zoho Mail's DKIM signature key (selector "zmail", generated in Zoho Admin Console → Domains → Email Authentication). Added by hand first, hence allow_overwrite.
resource "aws_route53_record" "dkim_zoho" {
  zone_id         = aws_route53_zone.main.zone_id
  name            = "zmail._domainkey.${var.domain}"
  type            = "TXT"
  ttl             = 300
  allow_overwrite = true
  records         = ["v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCK+dJmiNItno/MQkkysHp9JwGKzMf8M/51Bze01KAvdZudUEOKNZ2KBKP67vzVFaoxLCt7t9q/SPFvSWnW09UAya3eQOX1PIBMKqeXJ2Dl/nTCHPiiBO4DzvMJpMsIGyiQV/zBByujm/xSFercNtmaVmtE4b7aWRj6/jEdrGM6HQIDAQAB"]
}
