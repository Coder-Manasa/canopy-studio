# Canopy Studio – Interactive Product Configurator

Canopy Studio is a web-based product configurator for customizing canopy tents. It provides an interactive 2D design editor and a synchronized 3D preview, allowing customers to personalize individual tent panels and review their configuration before placing an order.

## Features

### Product Customization
- Independently customize 16 tent panels.
- Select fabric colors for individual panels.
- Upload images and logos.
- Add and edit text on panels.
- Adjust artwork positioning in the 2D editor.
- Keep artwork colors independent of fabric colors.

### 2D Editor and 3D Preview
- Interactive 2D artwork editor powered by Fabric.js.
- Real-time 3D product preview using Three.js and React Three Fiber.
- Synchronization of artwork and fabric customization between the editor and 3D preview.
- Preview different supported tent sizes.

### Configuration and Pricing
- Store customization as structured panel configuration data.
- Calculate pricing through a separate pricing service.
- Support a mock Add to Cart workflow.
- Generate a PDF configuration summary with customization and pricing information.

### Integration
- React and TypeScript architecture.
- Reusable components and services.
- Iframe embedding support.
- Mock Shopify/cart integration for demonstrating the order workflow.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| 3D Preview | Three.js, React Three Fiber, Drei |
| 2D Artwork Editor | Fabric.js |
| Styling and Icons | CSS, Lucide React |
| Configuration State | React state and structured TypeScript types |
| PDF Generation | jsPDF |
| Validation | Zod |
| Build | Vite, TypeScript |

## Supported Tent Models

The current project includes these 3D models:

- 5 × 5 ft
- 6.5 × 6.5 ft
- 8 × 8 ft

The reference product may show other sizes. Only the models listed above are currently included in this implementation.

## Getting Started

### Prerequisites
- Node.js
- npm

### Installation

Clone the repository:

```bash
git clone https://github.com/Coder-Manasa/demo.git
cd demo
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

### Production Build

Run the TypeScript checks and create a production build:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Iframe Embedding

The configurator can be embedded inside another webpage using an iframe.

Example:

```html
<iframe
  src="https://YOUR-DEPLOYED-CONFIGURATOR-URL/"
  title="Canopy Product Configurator"
  width="100%"
  height="850"
  style="border: 0;"
  loading="lazy"
  allow="fullscreen"
></iframe>
```

Replace the example URL with the deployed configurator URL.

The hosting environment must allow the configurator to be embedded. Production deployments should configure appropriate Content Security Policy `frame-ancestors` rules for the intended parent website.

A local iframe test page is available at:

```text
/embed-test.html
```

## Project Structure

The application is organized around reusable configuration, editor, preview, and service responsibilities.

- `src/` – React application and TypeScript source.
- `src/types/` – Shared configuration and panel types.
- `src/utils/` – Panel geometry and supporting utilities.
- `src/services/` – Pricing and cart-related service logic.
- `public/models/` – 3D tent model assets.
- `public/` – Static assets and iframe test page.

## Configuration Data

Each tent panel has its own configuration, including:

- Fabric color
- Artwork image
- Serialized artwork JSON

The configuration is maintained as structured data so it can be used by the preview, pricing workflow, cart integration, and PDF summary.

## Commerce Workflow

The project demonstrates a mock commerce workflow:

1. Customer selects a tent size.
2. Customer customizes individual panels.
3. Pricing service calculates a quote.
4. Customer can use the mock Add to Cart workflow.
5. A PDF summary can be generated for the configured product.

The current cart and pricing integrations are demonstration implementations, not a live Shopify checkout connection. A production integration would connect these services to the store's actual product, variant, and cart APIs.

## Future Improvements

- Connect to a live Shopify store and checkout.
- Add additional tent models and sizes, including the reference product's 10 × 10 ft model.
- Connect pricing to a production backend.
- Add persistent configuration storage and order retrieval.
- Expand production-ready validation and automated testing.

## Author

**Manasa K M**

GitHub: https://github.com/Coder-Manasa

---

Built as an interactive product configurator technical assessment.
