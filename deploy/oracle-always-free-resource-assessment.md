# Oracle Always Free Resource Assessment

This document records current official Oracle information available from the
official Oracle Cloud Free Tier page, Oracle Free Tier FAQ, Oracle compute shape
documentation, Oracle public IP documentation, and Oracle price-list page.

Current information can change. The account console and current Oracle
documentation must be checked again before resource creation.

## Current official status

Oracle current Free Tier page says:

- A US$300 cloud credit is available for 30 days in select countries.
- Always Free services remain available for unlimited time.
- Free Trial credits expire after 30 days or when consumed.
- Availability is subject to regional capacity.
- Exact regions available for Free Tier may differ during signup.
- One Oracle Cloud Free Trial or Always Free account is permitted per person.
- Card verification may use an authorization hold.
- Customers using only Always Free resources are not eligible for Oracle Support.

This project must use only Always Free resources.

## Resource classification

| Resource | Classification | Current assessment |
|---|---|---|
| AMD Micro VM | Always Free eligible | 2 AMD-based compute VMs, 1/8 OCPU and 1 GB memory each |
| Ampere A1 ARM VM | Always Free eligible | Current official JSON: 1,500 OCPU hours + 9,000 GB hours/month |
| Ubuntu 22.04/24.04 | Uncertain/manual confirmation | Ubuntu image availability on selected shape/region must be checked |
| Block Volume | Always Free eligible | 2 block volumes, 200 GB total, plus 5 volume backups |
| Object Storage | Always Free eligible | 20 GB total across standard/infrequent/archive |
| Outbound data transfer | Always Free eligible | Up to 10 TB/month in current official JSON |
| VCN | Always Free eligible | 2 VCNs with IPv4/IPv6 support |
| Public IPv4 | Uncertain/possible paid risk | Current official Free Tier JSON does not clearly list public IPv4 as Always Free |
| Reserved public IP | Uncertain/possible paid risk | Public IP docs show reserved/ephemeral types, but current free eligibility is not confirmed |
| Flexible load balancer | Always Free eligible | 1 instance, 10 Mbps |
| Flexible network load balancer | Always Free eligible | 1 instance |
| Managed PostgreSQL | Not selected | Oracle Database with PostgreSQL is not the existing PostgreSQL application architecture |
| Autonomous Database | Always Free eligible | Not selected; existing Express/PostgreSQL application must remain PostgreSQL |
| Domain/DNS | Not included in Always Free | Domain purchase or free DNS/hostname alternative required |
| HTTPS certificate | Free option possible | Caddy/Let's Encrypt can be free, but DNS/domain is required |
| Oracle Support | Not included | Always Free-only account has no Oracle Support entitlement |
| Free Trial credit | Free Trial only | US$300 for 30 days in select countries; do not create paid resources |
| Pay As You Go | Paid | Do not upgrade or enable |
| Paid load balancer | Paid | Not required |
| Paid managed database | Paid | Not required |
| Paid storage beyond limits | Paid | Not required |
| Paid public IPv4 | Possible paid | Manual confirmation required |
| Netlify Free frontend | Free plan | Current official pricing: $0 forever, 300 credit limit, custom domains/SSL, global CDN |

## AMD Micro VM

Current official Oracle Free Tier JSON:

- 2 AMD-based compute VMs
- 1/8 OCPU each
- 1 GB memory each

Assessment:

- Too small for Express + PostgreSQL + Caddy in production.
- It may be useful for a tiny test, but not recommended for this application.
- A database + API VM needs more memory and CPU.

## Ampere A1 ARM VM

Current official Oracle Free Tier JSON:

- 1,500 OCPU hours/month
- 9,000 GB hours/month
- Arm-based Ampere A1 cores and 12 GB memory
- Usable as 1 VM or 2 VMs

For a full month:

- 1,500 OCPU hours / 744 hours = approximately 2 OCPU
- 9,000 GB hours / 744 hours = approximately 12 GB memory

Recommended configuration:

- 1 Ampere A1 VM
- 2 OCPU
- 12 GB memory
- Ubuntu 22.04 or 24.04
- 50 GB boot volume initially
- Persistent upload volume if block volume capacity allows

This is the smallest suitable configuration for:

- Express
- PostgreSQL
- Caddy
- Basic monitoring/logging
- Product uploads

The current official JSON is different from older 4 OCPU/24 GB Always Free
descriptions. The current official JSON must be treated as authoritative for
the current account/region check.

## CPU/memory limits

Current official JSON:

- Ampere A1: 1,500 OCPU hours + 9,000 GB hours/month
- AMD Micro: 2 VMs, 1/8 OCPU and 1 GB memory each

The current Oracle price list also shows Ampere A1 paid pricing first 3,000
OCPU hours and 18,000 GB hours free for paid tenancy. That is not the same as
the current Always Free JSON. Do not use paid-tenancy pricing to claim
Always Free eligibility.

## Boot volume and storage

Current official JSON:

- 2 block volumes
- 200 GB total
- 5 volume backups

Recommended:

- 1 boot volume
- 1 attached upload volume if capacity remains
- Keep PostgreSQL data on the VM boot volume or a separate attached volume
- Use object storage for external logical backup copies

The 200 GB total is shared across block volumes. The boot volume consumes part
of the 200 GB. Do not assume 200 GB is available for uploads after the boot volume.

## Public IPv4

Current official Free Tier JSON does not clearly list public IPv4 as Always Free.

Oracle public IP documentation shows:

- Ephemeral public IP
- Reserved public IP
- Public subnet requirement
- Internet gateway requirement
- Public IP assignment to instance

Current public IPv4 price and Always Free eligibility are uncertain.

Before resource creation:

- Check the current Oracle Console.
- Check current Oracle public IP pricing.
- Confirm whether an ephemeral public IP is free.
- Confirm whether a reserved public IP is free.
- Confirm whether public IPv4 is included in Always Free.
- If uncertain, stop and ask for manual confirmation.

Do not create a paid reserved public IP.

## Bandwidth and network egress

Current official JSON:

- Outbound data transfer: up to 10 TB/month

Current Oracle current price page may have additional network pricing. The
10 TB figure is the current official Free Tier JSON. Confirm current account
terms before relying on it.

## Regional capacity

Oracle current Free Tier FAQ says:

- Free Tier availability is region-dependent.
- Exact regions differ during signup.
- Capacity limits apply.
- Out-of-host capacity may temporarily prevent creation.
- Try another availability domain.
- Wait and retry if capacity is unavailable.

Do not assume the selected region has Ampere A1 capacity.

## Domain and DNS

Always Free does not include a domain name.

Caddy HTTPS requires:

- A public DNS name
- DNS A record to the VM public IPv4
- A publicly reachable port 80/443
- Valid certificate issuance

Domain purchase may cost money. A free dynamic DNS/hostname option may exist,
but current availability and reliability must be manually confirmed.

For a zero-cost target:

- Use a supported free DNS/hostname if one is reliable.
- Or use a paid domain only if the owner approves the cost.
- Do not purchase a domain during this preparation phase.

## Backup requirements

Current official JSON:

- 5 volume backups
- 20 GB object storage total
- 10 TB outbound transfer

Recommended backup:

- PostgreSQL logical dump
- Upload archive
- SHA-256 checksum
- External copy to object storage or another approved location
- Restore test to a disposable database

Object storage 20 GB is shared across standard/infrequent/archive. A database
dump and upload archive may exceed 20 GB. Confirm actual upload size.

## Recommended smallest configuration

Recommended Always Free candidate:

- 1 Ampere A1 VM
- 2 OCPU
- 12 GB memory
- Ubuntu 22.04 or 24.04
- 50 GB boot volume
- 1 attached upload volume if block volume capacity allows
- PostgreSQL 16
- Express API
- Caddy
- 1 public IPv4 if confirmed free
- 1 DNS/domain/hostname
- Object storage for backup copies if within 20 GB

This is a candidate, not a guarantee.

The VM shape, region, public IPv4, storage, and capacity must be confirmed in
the Oracle Console.

## Cost protection checklist

Before creating any Oracle resource:

- [ ] Account is Free Tier/Always Free.
- [ ] No Upgrade/Pay As You Go action performed.
- [ ] Home region selected carefully.
- [ ] Ampere A1 shape available.
- [ ] 2 OCPU/12 GB configuration confirmed.
- [ ] Public IPv4 Always Free status confirmed.
- [ ] Reserved public IP cost confirmed.
- [ ] Boot volume and attached volume total confirmed.
- [ ] 200 GB block volume limit confirmed.
- [ ] 20 GB object storage limit confirmed.
- [ ] 10 TB outbound transfer limit confirmed.
- [ ] Domain/DNS cost confirmed.
- [ ] Caddy certificate/DNS prerequisites confirmed.
- [ ] No paid load balancer selected.
- [ ] No paid managed database selected.
- [ ] No paid third-party API selected.
- [ ] Billing alert configured after account creation.
- [ ] Owner approval recorded.

If any resource is uncertain or may incur a charge, stop and confirm manually.

## Netlify Free current pricing

Current official Netlify pricing page:

- Free plan: $0 forever
- 300 credit limit
- Custom domains and SSL
- Global CDN
- Unlimited deploy previews
- Functions/AI models
- Database/blob storage

Current official usage credit costs:

- Production deploy: 15 credits
- Bandwidth: 20 credits per GB
- Web requests: 2 credits per 10k requests
- Compute: 10 credits per GB-hour
- Server compute: 3 credits per GB-hour

The exact reset period for the 300 credit limit is not stated on the current pricing
page. Confirm the current Netlify billing/credit reset period before relying on
the free plan for production.

The static PWA is a good Netlify Free fit, but API traffic goes to Oracle, not
Netlify. The Netlify free credit limit may be consumed by production deploys,
bandwidth, requests, and build/compute usage.

## Official sources

- Oracle Cloud Free Tier: https://www.oracle.com/cloud/free/
- Oracle Cloud Free Tier FAQ: https://www.oracle.com/cloud/free/faq/
- Oracle compute shape documentation: https://docs.oracle.com/en-us/iaas/Content/Compute/References/computeshapes.htm
- Oracle public IP documentation: https://docs.oracle.com/en-us/iaas/Content/Network/Tasks/managingpublicIPs.htm
- Oracle price list: https://www.oracle.com/cloud/price-list/
- Netlify pricing: https://www.netlify.com/pricing/
