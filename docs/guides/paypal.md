<!--
kb_guide
kb_pwa
kb_everyone
kb_sync_latest_only
-->

# PayPal Integration

- [Overview](#overview)
- [Prerequisites](#prerequisites)
  - [Version Dependency for PayPal](#version-dependency-for-paypal)
- [Architecture](#architecture)
  - [Key Building Blocks](#key-building-blocks)
- [Adapter Types](#adapter-types)
  - [Buttons](#buttons)
  - [Messages](#messages)
  - [CardFields](#cardfields)
  - [GooglePay](#googlepay)
    - [Google Pay Payment Flow](#google-pay-payment-flow)
    - [Google Pay Production Checklist](#google-pay-production-checklist)
  - [ApplePay](#applepay)
    - [Apple Pay Payment Flow](#apple-pay-payment-flow)
    - [Domain Verification](#domain-verification)
- [Page Types](#page-types)
- [Styling Customization](#styling-customization)
  - [Pay Later Message Styling](#pay-later-message-styling)
- [Script Loading](#script-loading)
- [Pay Later Configuration](#pay-later-configuration)
- [Further References](#further-references)

## Overview

The PWA provides a component with the selector [`ish-payment-paypal`][payment-paypal.component.ts] that dynamically loads the PayPal SDK and renders the appropriate PayPal component based on the configured adapter type and page type.
The component supports:

- **Buttons**: PayPal checkout buttons for standard payments
- **Messages**: Pay Later messaging for promotional content
- **CardFields**: Hosted card input fields for credit card payments
- **GooglePay**: Google Pay button and functionality
- **ApplePay**: Apple Pay button and functionality

## Prerequisites

To use PayPal payment methods in the Intershop PWA, ensure that the following prerequisites are met:

1. The [Intershop PayPal Complete Payments Service Connector (PPCP Connector) version 3](https://knowledge.intershop.com/kb/index.php/Display/4815Z5) is installed and configured in Intershop Commerce Management.
2. The PayPal Common Configuration Service is configured in Intershop Commerce Management, and the onboarding process has been successfully completed.
3. The PayPal payment methods are activated and configured in Intershop Commerce Management.

### Version Dependency for PayPal

| Component                                                                | Version  |
| ------------------------------------------------------------------------ | -------- |
| Intershop (PPCP Connector) for Messages, PayPal Checkout and Credit Card | > 3.0.0  |
| Intershop (PPCP Connector) to apply Google Pay and Apple Pay             | > 3.1.0  |
| ICM                                                                      | > 14.2.2 |
| Google Pay JS API                                                        | 2.0      |
| Apple Pay JS API                                                         | 4        |
| PayPal JavaScript SDK                                                    | 5        |

## Architecture

The PayPal integration follows a modular architecture with clear separation of concerns:

```
src/app/core/utils/paypal/
├── adapters/
│   ├── paypal-buttons/                 # PayPal Buttons adapter
│   ├── paypal-card-fields/             # PayPal Card Fields adapter
│   ├── paypal-messages/                # PayPal Pay Later Messages adapter
│   ├── paypal-google-pay/              # PayPal Google Pay adapter
│   ├── paypal-apple-pay/               # PayPal Apple Pay adapter
│   ├── paypal-adapters.builder.ts      # Factory for creating adapters
│   └── paypal-adapters.styling.ts      # Centralized styling configuration
├── paypal-config/
│   └── paypal-config.service.ts        # SDK loading and configuration
├── paypal-data-transfer/
│   └── paypal-data-transfer.service.ts # Data communication service
└── paypal-model/
    └── paypal.model.ts                 # PayPal SDK interfaces
```

### Key Building Blocks

| Component                 | Purpose                                                                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `PaymentPaypalComponent`  | Main Angular component for rendering PayPal elements                                                                                         |
| `PaypalAdaptersBuilder`   | Factory service that creates appropriate PayPal SDK adapters                                                                                 |
| `PaypalConfigService`     | Handles SDK script loading and URL construction                                                                                              |
| `PaypalCardFieldsAdapter` | Representation of the PayPal SDK Card Fields object, responsible for rendering PayPal card fields and handling the associated callbacks      |
| `PaypalButtonsAdapter`    | Representation of the PayPal SDK Buttons object, responsible for rendering PayPal buttons and handling the associated callbacks              |
| `PaypalMessagesAdapter`   | Representation of the PayPal SDK Messages object, responsible for rendering PayPal Pay Later messages                                        |
| `PaypalGooglePayAdapter`  | Representation of the PayPal SDK Google Pay object, responsible for rendering PayPal Google Pay button and handling the associated callbacks |
| `PaypalApplePayAdapter`   | Representation of the PayPal SDK Apple Pay object, responsible for rendering PayPal Apple Pay button and handling the associated callbacks   |

## Adapter Types

The [`ish-payment-paypal`][payment-paypal.component.ts] component supports different adapter types:

- Buttons
- Messages
- CardFields
- GooglePay
- ApplePay

### Buttons

This adapter type is used to display PayPal checkout buttons for both standard and express payments.
The rendering is performed by the [`PayPalButtonsAdapter`][paypal-buttons.adapter.ts].
This component also provides the callback methods that are required by the PayPal JavaScript SDK Buttons API.

To use the `ish-payment-paypal` component with the Buttons adapter type:

1. Set the `adapterType` input to `Buttons`.
2. The `pageType` is required to apply the appropriate SDK styling options.
3. Specify the `selectedPaymentMethod` so that the component can load the correct SDK for PayPal Buttons.

The following example shows how to integrate [`ish-payment-paypal`][payment-paypal.component.ts] for the corresponding adapter type `Buttons` into any component:

```html
<ish-payment-paypal adapterType="Buttons" pageType="cart" [selectedPaymentMethod]="paypalPaymentMethod" />
```

### Messages

This adapter type is used to display Pay Later messaging on various pages (home, category, product details, cart, checkout) based on the configuration in Intershop Commerce Management.
The rendering is performed by the [`PaypalMessagesAdapter`][paypal-messages.adapter.ts].
It is not necessary to set the `adapterType` input for messages, as it is the default type when no `adapterType` is provided.
However, the `pageType` input is required to apply the appropriate SDK styling options and to determine the visibility of Pay Later messages based on the configuration in Intershop Commerce Management.

The following example shows how to integrate [`ish-payment-paypal`][payment-paypal.component.ts] for the corresponding adapter type `Messages` into any component:

```html
<ish-payment-paypal pageType="home" />
```

### CardFields

This adapter type is used to provide card input fields for direct credit/debit card payments (Advanced Card Payments).
The rendering is performed by the [`PaypalCardFieldsAdapter`][paypal-card-fields.adapter.ts].
This component also provides input validation, error handling, and the callback methods that are required by the PayPal JavaScript SDK Buttons API.

The following example shows how to integrate [`ish-payment-paypal`][payment-paypal.component.ts] for the corresponding adapter type `CardFields` into any component:

```html
<ish-payment-paypal adapterType="CardFields" pageType="checkout" [selectedPaymentMethod]="paymentMethod" />
```

### GooglePay

This adapter type is used to provide the Google Pay button and the corresponding functionality.
The rendering is performed by the [`PaypalGooglePayAdapter`][paypal-google-pay.adapter.ts].
This component also provides the callback methods that are required by the [`PayPal JavaScript SDK Google Pay API`](https://developer.paypal.com/docs/checkout/apm/google-pay).

#### Google Pay Payment Flow

When the user authorizes a payment in the Google Pay sheet, the `onPaymentAuthorizedCallback` method handles the following flow:

1. **ICM Order Creation**: Initiates order creation in Intershop Commerce Management
2. **PayPal Order Confirmation**: Confirms the order with PayPal using the Google Pay payment data
3. **3D Secure Handling**: If Strong Customer Authentication (SCA) is required (`PAYER_ACTION_REQUIRED`), the `initiatePayerAction()` method is called to display the 3DS authentication iframe.
4. **Order Completion**: Continues with ICM order creation regardless of the PayPal confirmation result, as the Commerce Management handles the final payment state

The following example shows how to integrate [`ish-payment-paypal`][payment-paypal.component.ts] for the corresponding adapter type `GooglePay` into any component:

```html
<ish-payment-paypal adapterType="GooglePay" pageType="checkout" [selectedPaymentMethod]="paypalMethod" />
```

#### Google Pay Production Checklist

Before going live with Google Pay, ensure the following requirements are met:

| Requirement                         | Description                                                                                                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| HTTPS                               | SSL certificate must be configured on your domain                                                                                                                  |
| PayPal Live Credentials             | Production Client ID and Merchant ID from PayPal                                                                                                                   |
| Google Merchant ID                  | Obtained from [Google Pay & Wallet Console](https://pay.google.com/business/console) (free registration required)                                                  |
| PayPal Production Onboarding        | Complete [PayPal Production Onboarding](https://www.paypal.com/bizsignup/add-product?product=payment_methods&capabilities=GOOGLE_PAY) (free registration required) |
| Google Review                       | Integration approved by Google                                                                                                                                     |
| Domain Verification                 | Domain must be verified with Google                                                                                                                                |
| Intershop Commerce Management (ICM) | Commerce Management must be configured with production credentials                                                                                                 |

> [!NOTE]
> The `environment` parameter for the Google Pay `PaymentsClient` defaults to `'TEST'`.
> For a live system, this must be explicitly set to `'PRODUCTION'`.
> You can configure this via the PWA environment parameter `paypalClientConfig.googlePayEnvironment`.
>
> Example for the specification of the `paypalClientConfig` configuration via `environment` file:
>
> ```ts
>  paypalClientConfig: {
>    googlePayEnvironment: 'PRODUCTION',
>  },
> ```

### ApplePay

This adapter type is used to provide the Apple Pay button and the corresponding functionality.
The rendering is performed by the [`PaypalApplePayAdapter`][paypal-apple-pay.adapter.ts].
This component also provides the callback methods that are required by the [`PayPal JavaScript SDK Apple Pay API`](https://developer.paypal.com/docs/checkout/apm/apple-pay).

#### Apple Pay Payment Flow

When the user clicks the Apple Pay button, the `onApplePayButtonClicked` method initiates the following flow:

1. **ICM Order Creation**: Initiates order creation in Intershop Commerce Management asynchronously
2. **ApplePaySession Creation**: Creates the `ApplePaySession` synchronously from the user gesture (required by Apple Pay)
3. **Merchant Validation**: The `onvalidatemerchant` callback validates the merchant with PayPal using the validation URL.
4. **Payment Authorization**: The `onpaymentauthorized` callback confirms the order with PayPal using the Apple Pay token and billing contact data.
5. **Order Completion**: Continues with ICM order creation and completes the Apple Pay session with success or failure status
6. **Cancellation Handling**: If the user cancels the Apple Pay sheet, the `oncancel` callback triggers ICM order creation cleanup to remove the pending order.

The following example shows how to integrate [`ish-payment-paypal`][payment-paypal.component.ts] for the corresponding adapter type `ApplePay` into any component:

```html
<ish-payment-paypal adapterType="ApplePay" pageType="checkout" [selectedPaymentMethod]="paypalMethod" />
```

#### Domain Verification

Apple Pay requires domain verification to ensure that only authorized domains can process Apple Pay transactions.
This is accomplished by serving an Apple domain association file at the _/.well-known/apple-developer-merchantid-domain-association_ path.
The `/.well-known/` directory is a standardized location on web servers (defined by [RFC 8615](https://datatracker.ietf.org/doc/html/rfc8615)) used to host site-wide metadata files.

The domain verification file is provided by PayPal during the merchant onboarding process and must be accessible from the PWA's root domain.

For detailed instructions on how to configure the PWA to serve well-known files, see the [Well-Known Resources Guide](./well-known-resources.md).

## Page Types

The page type is required for various processes:

- **URL parameter**: The page types are required as script loader URL parameter `data-page-type`.
- **Styling**: Page types allow you to apply different styles to the component.
- **Pay Later handling**: The page type is also used to determine the visibility of Pay Later messages and buttons, which can be configured separately for each page type in Intershop Commerce Management.

## Styling Customization

This section explains how to style PayPal components in the Intershop PWA using the styling options provided by the [`PayPal JavaScript SDK`][PayPal JavaScript SDK Reference].

All styling configurations are located in [_paypal-adapters.styling.ts_][paypal-adapters.styling.ts].

### Pay Later Message Styling

The styling of PayPal messages depends on the page type.

```typescript
// This example shows the Pay Later messages styling for the component with pageType `home`.
export const PAYPAL_MESSAGE_STYLING = {
  home: { layout: 'flex', color: 'white-no-border', ratio: '20x1' },
  ...
};
```

## Script Loading

Depending on the configured adapter type, the PayPal integration dynamically loads the appropriate SDK instance with the necessary parameters (e.g., `client-id`, `merchant-id`, `currency`, `locale`, `intent`) via the [`PaypalConfigService`][paypal-config.service.ts].
Since the PayPal SDK URL parameters can differ for each payment method, the script URL is loaded with a unique namespace to avoid conflicts when multiple instances are required.
The namespace format is `PPCP_<payment_method_id>` for `Buttons` and `CardFields`, and `PPCP_MESSAGES` for Pay Later Messages.

```typescript
// Namespace format: PPCP_<payment_method_id> or PPCP_MESSAGES
const paypalObject = window['PPCP_FAST_CHECKOUT'];
```

Loading is handled by the [`PaypalConfigService`][paypal-config.service.ts], which constructs the SDK URL with necessary parameters and uses the [`ScriptLoaderService`][script-loader.service.ts] to load the script dynamically.

The [`ScriptLoaderService`][script-loader.service.ts] is a core utility service for dynamically loading external JavaScript files into the DOM.
It provides the following features:

- **Caching**: Prevents duplicate script loading by maintaining caches for loaded and currently loading scripts
- **Namespace support**: Uses `data-namespace` attributes as cache keys to handle scripts with dynamic URLs (e.g., PayPal SDK URLs that change with locale/currency)
- **Script attributes**: Supports `type`, `integrity`, `crossorigin`, and custom data attributes
- **Observable-based API**: Returns an `Observable<ScriptType>` for tracking load status

## Pay Later Configuration

The visibility of Pay Later messages or Pay Later buttons is controlled by the settings of the PayPal Common Configuration Service in Intershop Commerce Management.

<a href="paypal-pay-later.png" target="_blank"><img alt="PayPal Pay Later configuration in Intershop Commerce Management" src="paypal-pay-later.png" width="50%"/></a>

The PayPal configuration is retrieved from Intershop Commerce Management via the configurations endpoint.

The following example shows how to integrate the PayPal component on the product detail page to display Pay Later messages if Intershop Commerce Management settings are to be taken into account:

```html
@if ('payment.paypal.payLaterPreferences.PayLaterMessagingProductDetailsEnabled' | ishServerSetting) {
<ish-payment-paypal [pageType]="'product-details'" />
}
```

## Further References

- [PayPal JavaScript SDK Reference](https://developer.paypal.com/sdk/js/)
- [PayPal Pay Later Messaging](https://developer.paypal.com/docs/checkout/pay-later/integrate/)
- [PayPal Advanced Card Payments](https://developer.paypal.com/docs/multiparty/checkout/advanced/integrate/)
- [Public Release Note - PayPal Complete Payments Service Connector 3](https://knowledge.intershop.com/kb/index.php/Display/4815Z5)

[payment-paypal.component.ts]: ../../src/app/shared/components/payment/payment-paypal/payment-paypal.component.ts
[paypal-adapters.styling.ts]: ../../src/app/core/utils/paypal/adapters/paypal-adapters.styling.ts
[paypal-config.service.ts]: ../../src/app/core/utils/paypal/paypal-config/paypal-config.service.ts
[script-loader.service.ts]: ../../src/app/core/utils/script-loader/script-loader.service.ts
[paypal-buttons.adapter.ts]: ../../src/app/core/utils/paypal/adapters/paypal-buttons/paypal-buttons.adapter.ts
[paypal-messages.adapter.ts]: ../../src/app/core/utils/paypal/adapters/paypal-messages/paypal-messages.adapter.ts
[paypal-card-fields.adapter.ts]: ../../src/app/core/utils/paypal/adapters/paypal-card-fields/paypal-card-fields.adapter.ts
[PayPal JavaScript SDK Reference]: https://developer.paypal.com/sdk/js/reference
[paypal-google-pay.adapter.ts]: ../../src/app/core/utils/paypal/adapters/paypal-google-pay/paypal-google-pay.adapter.ts
[paypal-apple-pay.adapter.ts]: ../../src/app/core/utils/paypal/adapters/paypal-apple-pay/paypal-apple-pay.adapter.ts
