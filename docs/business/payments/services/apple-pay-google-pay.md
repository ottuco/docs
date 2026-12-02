---
title: Enable Apple Pay and Google Pay
sidebar_label: Enable Apple Pay and Google Pay
description: How a merchant gets Apple Pay and Google Pay turned on in Ottu, step by step, what Ottu needs from you, and why a button may not show.
---

# Enable Apple Pay and Google Pay

Apple Pay and Google Pay let your customers pay with the cards saved in their Apple or Google wallet, on their phone, laptop or watch, without typing a card number. This page shows how to get each one turned on for your Ottu account, what Ottu needs from you, and what to check when the button does not show.

Ottu shows Apple Pay and Google Pay as **payment services**: a set-up in the Ottu Dashboard that links your Apple or Google account to one of your [connectors](/business/payments/gateways) (what links your business to a payment provider such as MPGS, Cybersource or KNET). The button then appears on Ottu's checkout page and in the [Checkout SDK](/developers/payments/checkout-sdk/web) for every payment that uses that connector.

## Before you start

You need:

- **A connector whose payment provider supports the wallet.** For Apple Pay, Ottu's own Apple Pay service (the button on Ottu's checkout page) works with **MPGS**, **Cybersource** or **KNET** connectors; with another provider, ask Ottu support first. For Google Pay, the payment provider must accept Google Pay tokens, for example **MPGS** or **Cybersource**. The [Connectors catalogue](/business/payments/gateways) shows the wallets of each provider on its card. Ask Ottu support if you are unsure.
- **For Apple Pay:** an [Apple Developer](https://developer.apple.com) account in your company's name. Apple Pay through Ottu works in Kuwait, Saudi Arabia and Bahrain.
- **For Google Pay:** a business profile in the [Google Pay & Wallet Console](https://pay.google.com/business/console).
- **Access to the Ottu Dashboard's Administration Panel**, or Ottu support to do the dashboard steps for you.

<details>
<summary>Payment providers in Ottu's catalogue that support Apple Pay or Google Pay</summary>

Many of these offer the wallet on their own payment page (see the note below), not through Ottu's Apple Pay or Google Pay service.

- **Apple Pay:** Al Rajhi Bank, Amazon Payment Services, Bede, CCAvenue, Checkout.com, Cybersource, eNet, Fawry, Fiserv, Geidea, Hesabe, HyperPay, KNET, Moyasar, MPGS, MyFatoorah, NBO Gateway, Network International (NI), Paymob, PayU, QPay (NAPS), SkipCash, Smartpay, Sohar International, Tabby, Taly, Tamara, Tap Payments, TESS Payments, UPayments, urpay.
- **Google Pay:** Al Rajhi Bank, Checkout.com, Cybersource, Fiserv, Hesabe, MPGS, MyFatoorah, Network International (NI), PayU, SkipCash, Taly, Tap Payments, TESS Payments.

</details>

:::note
Some connectors send the customer to the payment provider's own payment page, and that page may offer Apple Pay or Google Pay by itself. In that case the wallet is turned on with the payment provider, not in Ottu. Ottu support can tell you which kind of connector you have.
:::

## What Ottu needs from you

| | Apple Pay | Google Pay |
|---|---|---|
| Your wallet merchant ID | Apple Merchant ID, for example `merchant.net.ottu.demo` (you create it) | Google Pay merchant ID, starting with `BCR2DN` (from the Google Pay & Wallet Console) |
| The name customers see on the payment sheet | Display Name | Merchant Name, up to 25 characters |
| Your domain | The domain customers pay on, for example `yourbusiness.ottu.net`, verified with Apple | Not needed in Ottu; Google reviews your website before going live |
| Certificates | Merchant Identity Certificate (`.cer` from Apple), and the Payment Processing Certificate for your payment provider | None |
| Payment provider details | The Payment Processing Certificate set up with MPGS or Cybersource | Your merchant ID at the payment provider (Ottu calls it **Gateway Merchant ID**), for example your MPGS merchant ID |
| Connector | The connector the payment service uses | The connector the payment service uses |

:::warning
For Google Pay, do not mix up the two merchant IDs. The **Merchant ID** is your Google Pay ID (`BCR2DN...`). The **Gateway Merchant ID** is your ID at the payment provider. If they are swapped, the Google Pay sheet opens but the payment provider rejects every payment.
:::

## Enable Apple Pay

1. **Ask Ottu support** to confirm that your connector supports Apple Pay, and which payment provider it uses (MPGS, Cybersource or KNET).
2. **Create an Apple Merchant ID.** In your Apple Developer account, go to **Certificates, IDs & Profiles** > **Identifiers** > **Merchant IDs** and click **+**. Use your Ottu domain in reverse order as the identifier, for example `net.ottu.demo` for `demo.ottu.net`. Apple puts `merchant.` in front, so the full Merchant ID is `merchant.net.ottu.demo`: this is the value that goes in Ottu's **Apple Merchant Identifier**. Full steps: [Creating Merchant ID](/business/payments/services/apple-pay/#creating-merchant-id).
3. **Add your domain in Apple.** Open the Merchant ID, click **Add Domain**, enter the domain customers pay on, and download the verification `.txt` file.
4. **Add the Apple Pay service in Ottu.** In the Ottu Dashboard, open the **Administration Panel** > **Payment Service** > **Add payment service**. Fill in **Name**, **Code**, **Apple Merchant Identifier**, **Display Name** and **Domain**, upload the verification file, choose the connector in **PG**, and click **Save**.
5. **Verify the domain in Apple.** Back in the Apple Developer account, under **Merchant Domains**, click **Verify**. Full steps for 3 to 5: [Adding and Verifying a Domain](/business/payments/services/apple-pay/#adding-and-verifying-a-domain).
6. **Create the Merchant Identity Certificate.** In Ottu, open the Apple Pay service and click **Download CSR file**. In Apple, under **Apple Pay Merchant Identity Certificate**, click **Create Certificate**, upload that CSR and download the `.cer` file. Upload the `.cer` file to the same Apple Pay service in Ottu and save: Ottu makes the PEM certificate and key file itself. Full steps: [Creating Apple Pay Certificates](/business/payments/services/apple-pay/#creating-apple-pay-certificates).
7. **Create the Payment Processing Certificate** for your payment provider, so it can read the encrypted Apple Pay payment: [with MPGS](/business/payments/services/apple-pay/setup-mpgs) or [with Cybersource](/business/payments/services/apple-pay/setup-cybersource). For KNET, Ottu support does this step with you.
8. **Test.** Open a payment link or your checkout on an iPhone or a Mac with Safari, with a card in Apple Wallet. The Apple Pay button shows, and a test payment goes through.

:::tip
Apple's certificates expire. Apple shows each one's expiry date under **Certificates, IDs & Profiles**. Put a reminder in your calendar: when the Merchant Identity Certificate expires, repeat step 6; when the Payment Processing Certificate expires, repeat step 7.
:::

## Enable Google Pay

1. **Ask Ottu support** to confirm that your connector's payment provider accepts Google Pay. Note your merchant ID at that provider (the **Gateway Merchant ID**): it is in your contract or the provider's portal, for example your MPGS merchant ID, and Ottu support can confirm it.
2. **Get your Google Pay merchant ID.** Sign in to the [Google Pay & Wallet Console](https://pay.google.com/business/console) with your company's Google account, complete the business profile, and copy the merchant ID (it starts with `BCR2DN`).
3. **Add the Google Pay service in Ottu.** In the Ottu Dashboard, open the **Administration Panel** > **Payment Service** and add a **Google Pay Service**. Fill in:
   - **Name** and **Code**: a name and a short code for this service.
   - **Merchant ID**: your Google Pay merchant ID (`BCR2DN...`).
   - **Merchant Name**: the name customers see on the Google Pay sheet, up to 25 characters.
   - **Gateway Merchant ID**: your merchant ID at the payment provider, from step 1.
   - **PG MID**: the connector this service uses.
   - **Enable 3DS**: keep it turned on, so the payment provider runs 3-D Secure checks when needed.
4. **Ask Google for production access.** In the Google Pay & Wallet Console, open **Google Pay API**, add the website where customers pay, and submit it with the screenshots Google asks for. Google approves the website before live payments work.
5. **Test.** Open a payment link or your checkout in Chrome or on an Android phone. The Google Pay button shows, and a test payment goes through. A customer without a saved card can add one from the Google Pay sheet.

## Show the buttons at checkout

- **Ottu's checkout page and payment links:** the buttons show by themselves when the payment uses a connector that has the Apple Pay or Google Pay service.
- **Checkout SDK on your website or app:** the SDK shows the buttons when the session's connector codes (`pg_codes`) include a connector with the service. Your developer can limit or style the buttons: see [Checkout SDK](/developers/payments/checkout-sdk/web).
- **E-commerce plugins:** on WooCommerce, Magento 2 and Odoo, Ottu's plugin shows every payment method active on your Ottu account, so the buttons show once the service is set up. On other platforms, customers reach Apple Pay and Google Pay on Ottu's checkout page. See [E-commerce platform plugins](/business/integrations#e-commerce-platform-plugins).
- **Your own buttons:** developers who draw the wallet buttons themselves send the payment to Ottu with [Native Payments](/developers/payments/native-payments).

## Why doesn't the button show?

| What you see | What to check |
|---|---|
| No Apple Pay button anywhere | The customer must use an Apple device and a browser that supports Apple Pay (Safari). On other devices the button is hidden on purpose. |
| No Apple Pay button on your own domain | Your domain must be added and verified in the Apple Merchant ID, and set as **Domain** in the Ottu Apple Pay service. |
| Apple Pay stopped working | A certificate may have expired: check the dates in your Apple Developer account, then repeat step 6 or 7 of [Enable Apple Pay](#enable-apple-pay) for the expired one. |
| No button for one payment | The payment's connector codes do not include the connector that has the Apple Pay or Google Pay service. |
| Google Pay sheet opens, payment is declined | The **Merchant ID** and the **Gateway Merchant ID** may be swapped in the Google Pay service, or Google has not approved the website yet. |

If you still cannot find the cause, send Ottu support the payment's order number or session ID and the device and browser used.

## What's Next?

- **[Apple Pay](/business/payments/services/apple-pay/)**: the full Apple Pay set-up, with screenshots
- **[Samsung Wallet](/business/payments/services/samsung-wallet)**: set up Samsung Wallet for customers on Samsung devices
- **[Connectors](/business/payments/gateways)**: see which payment providers support each wallet
- **[Native Payments](/developers/payments/native-payments)**: for developers who draw their own Apple Pay and Google Pay buttons
