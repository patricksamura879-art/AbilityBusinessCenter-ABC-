# Oracle Cloud Account Registration Guide

This guide is for the Oracle Cloud account registration step only. It does not create
Oracle resources, change billing, or enter payment details.

## Official links

- Oracle Cloud Free Tier: https://www.oracle.com/cloud/free/
- Official signup: https://signup.cloud.oracle.com/
- Oracle Cloud sign-in: https://www.oracle.com/cloud/sign-in.html
- Oracle Cloud Free Tier FAQ: https://www.oracle.com/cloud/free/faq/

Use only the official Oracle links above. Do not use third-party signup links.

## 1. Open the official signup page

1. Open https://www.oracle.com/cloud/free/.
2. Select **Start for free** or **Sign up now**.
3. Confirm the URL changes to the official Oracle signup domain.
4. Do not enter any personal information in this project chat or in Copilot.

## 2. Enter accurate registration information

Use accurate, current, and consented information:

- Country/territory
- Name
- Email address
- Contact information
- Account/company information requested by Oracle
- Billing/card information if Oracle requests it

Do not use a fictional identity or another person's identity.

Oracle may require a valid credit/debit card for identity verification. Oracle's
current Free Tier FAQ says:

- Credit cards and debit cards that function like credit cards are accepted.
- Debit cards with a PIN, virtual/single-use cards, and prepaid cards are not accepted.
- Oracle may place a temporary authorization hold.
- The hold is removed by the bank, typically within several days.
- The hold does not mean a purchase was made.

Do not enter card details into this project chat or into Copilot.

## 3. Verify email

1. Check the email account used for registration.
2. Open the official Oracle verification email.
3. Complete email verification.
4. If the email does not arrive, check spam/junk and request a new official verification email.
5. Do not continue with an unverified account.

## 4. Choose a tenancy name

The tenancy name identifies your Oracle Cloud account.

Choose:

- A stable, readable name
- A name that is easy to recognize
- A name that does not contain passwords or secrets

Do not use a personal secret or a production password in the tenancy name.

Before submitting, verify the tenancy name because account naming and rename
options can change.

## 5. Select the home region carefully

The home region is a long-term account setting.

Select a region that:

- Is close to the owner/laptop/phone users
- Has commercial OCI service availability
- Has Always Free capacity
- Is available during signup

Oracle's current Free Tier page says exact Free Tier regions may differ during
signup and that an adjacent region may be needed if the first-choice region is
not available.

Do not assume the desired region has Always Free capacity. Capacity is
region-dependent and can change.

## 6. Payment-card verification

Oracle may request card verification.

Expected behavior:

- Oracle may validate the card.
- Oracle may place a temporary authorization hold.
- The hold is removed by the card issuer.
- No actual purchase should occur from the hold.
- A virtual/single-use/prepaid card may be rejected.

Do not:

- Enter card details into this project chat.
- Enter card details into Copilot.
- Click Upgrade.
- Enable Pay As You Go.
- Create paid resources.

If card verification fails:

- Confirm the card is a credit card or debit card that functions like a credit card.
- Confirm the card is not a PIN debit, virtual, single-use, or prepaid card.
- Contact the bank/card issuer.
- Retry only through the official Oracle signup flow.

## 7. Avoid upgrading to Pay As You Go

Do not click:

- Upgrade
- Pay As You Go
- Monthly Flex
- Billing upgrade
- Convert to paid account

The current Oracle Free Tier FAQ says:

- Free Trial provides US$300 credit for 30 days.
- If you do nothing after the trial period, Always Free services may continue.
- A paid account is not required to continue using eligible Always Free services.
- Upgrading can cause billing and paid resource behavior.

The account may initially show Free Trial credit. This is not permission to create
paid resources. The objective is to use only Always Free resources.

## 8. Identify Always Free services

In the Oracle Console, check the service/resource creation screen for:

- Always Free label
- Free Tier designation
- Monthly free limit
- Region availability
- Capacity availability

Current official Oracle Free Tier services include AMD Compute, Ampere A1 Compute,
Block Volume, Object Storage, Archive Storage, VCN, monitoring/logging, and
other services. Exact limits and regional availability can change.

Do not assume a service is free because it appears in the Free Tier page.
Confirm the specific resource shape and limit.

## 9. Registration failure

If registration fails:

1. Record the exact Oracle error text.
2. Confirm email, country, address, and card details are accurate.
3. Confirm the card is accepted by Oracle.
4. Check Oracle account support/chat.
5. Do not create multiple accounts.
6. Do not repeatedly attempt with different identities.
7. Stop and ask for help if Oracle requests a paid upgrade or unclear billing.

Oracle current FAQ says account support/chat is available for signup/sign-in
problems, including MFA.

## 10. Before creating any resource

Before any Oracle VM, database, storage, network, or domain:

- Confirm the account is Free Tier/Always Free.
- Confirm the home region.
- Confirm the VM shape is Always Free.
- Confirm the public IPv4 cost.
- Confirm storage limits.
- Confirm network egress limits.
- Confirm no paid resource is selected.
- Confirm no Upgrade/Pay As You Go action was performed.
- Obtain explicit approval for the resource creation step.

No Oracle resource should be created during account registration.
