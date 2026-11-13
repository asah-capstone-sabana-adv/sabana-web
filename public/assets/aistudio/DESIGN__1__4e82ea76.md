---
version: alpha
name: Sabana Adventure Rental Dashboard Template
description: A clean, professional adventure equipment rental dashboard with a distinct forest-green aesthetic and structured management workflows.
colors:
  primary: "#185c47"
  primary-light: "#e9f2ed"
  background: "#f8fafc"
  surface: "#ffffff"
  muted: "#8a9099"
  border: "#e9ebed"
  growth: "#3d8967"
  amber: "#b48a38"
  gray: "#87919b"
typography:
  fontFamily: "Arial, sans-serif"
  baseSize: "13px"
  lineHeight: "1.5"
  h1: "27px"
  h2: "14px"
  nav-label: "10px"
spacing:
  sidebarWidth: "232px"
  topbarHeight: "83px"
  containerGap: "18px"
rounded:
  standard: "8px"
  card: "11px"
  button: "7px"
components:
  badge: "{colors.primary-light} background with {colors.primary} text"
  card: "{colors.surface} background with 1px {colors.border} border"
  nav-link: "transparent background, {colors.primary-light} on active"
---

## Overview
Sabana Adventure is a specialized dashboard designed for managing outdoor equipment rentals. The visual personality is professional yet grounded, utilizing a deep forest green (`#185c47`) as its primary identity color to evoke the outdoors. The interface is high-density, focusing on data clarity through structured cards, precise typography, and a consistent sidebar-and-workspace layout. It avoids excessive flair, opting for a clean, utilitarian aesthetic suitable for administrative tasks.

## Colors
- **Brand Palette**: The primary color is a dark green (#185c47), used for the brand icon, active navigation states, and primary action buttons. A lighter tint (#e9f2ed) provides subtle backgrounds for active links and badges.
- **Interface Grays**: Backgrounds use a very light slate (#f8fafc). Borders are consistently light (#e9ebed). Muted text uses #8a9099 for captions and #a0a5ac for labels.
- **Semantic Colors**: Growth or success states use green (#3d8967). Warning or pending states use amber (#b48a38). Completed or neutral states use gray (#87919b).

## Typography
- **Primary Font**: Arial or generic sans-serif is used throughout, maintaining a system-standard feel.
- **Headings**: H1 titles use 27px with a tight letter-spacing (-1px). H2 card headers use 14px with semi-bold weights.
- **Utility Text**: Navigation labels and small captions use very small sizes (9px to 10px) with increased letter-spacing (1.5px to 3.1px) to maintain readability at high density.
- **Numeric Data**: Large stat values mirror the H1 size (27px) and weight for immediate visibility.

## Layout
- **Shell**: A fixed left-sidebar (232px) coupled with a fluid workspace area. The main workspace is constrained to a max-width of 1600px.
- **Grid System**: The dashboard utilizes a CSS Grid approach for the stats row (4-column) and the charts section (1.75fr / 1fr split).
- **Responsive Behavior**:
  - Below 1150px: Sidebar shrinks and padding reduces.
  - Below 850px: Sidebar collapses to 75px showing only icons; stats stack to 2 columns.
  - Below 560px: Sidebar is hidden; topbar height reduces; breadcrumbs are removed in favor of a mobile brand label.

## Elevation & Depth
- **Surfaces**: Most cards and panels are flat with a 1px border.
- **Modals**: Dialogs use a distinct elevation strategy with a large, soft shadow (`0 24px 80px #16382725`) and a backdrop-filter blur (4px) to create deep focus.
- **Tabs**: Active tabs in the table toolbar use a subtle shadow (`0 1px 4px #0000000b`) to appear slightly lifted from the button group container.

## Shapes
- **Radius Language**: Standard components like buttons and nav links use an 8px radius. Cards are slightly more rounded at 11px. Dialogs use a much larger 16px radius for a friendlier, modern feel.
- **Avatars**: Profiles and customer list items use perfectly circular (50%) clipping.

## Components
- **Sidebar**: Contains the brand logo, categorized navigation links with active states, and a unique "Help Card" styled with a separate border and background color.
- **Stats Card**: Features a top-aligned label and icon, a large numeric value, and a footer showing growth percentages.
- **Revenue Chart**: A custom SVG area chart with a linear gradient fill (`#8bb69c` to transparent) and dashed grid lines.
- **Donut Chart**: A conic-gradient SVG representation of inventory categories with a centered total value.
- **Data Table**: Features a shaded header row (#fafbfc), 1px horizontal borders, and integrated badges for status indicators.
- **Action Buttons**: Primary buttons use the brand green; secondary buttons use a white/gray bordered style. A special "AI Extraksi Chat" button uses a dark gradient and internal inset shadows.

## Page Sections
### Navigation Sidebar
A fixed vertical bar containing the "sabana." brand logo (SVG mountain icon). It includes a "WORKSPACE" section with links for Dashboard, Penyewaan, Inventaris, and Laporan. At the bottom, it houses a help utility and account access.

### Topbar
A horizontal header showing the breadcrumb path (e.g., Workspace / Dashboard), a search input with an integrated SVG icon, a notification bell with a numeric indicator dot, and the user profile dropdown.

### Hero Heading
A summary area containing the page title ("Dashboard") and a personalized greeting with a sun icon. To the right, utility actions allow for period selection and creating new orders.

### Stats Overview
A row of four cards summarizing Revenue, Total Rentals, Active Rentals, and New Customers. Each includes specific SVG icons and directional growth indicators.

### Analytics Section
A two-column area. The left side holds a detailed revenue chart for the current month vs. the previous month. The right side contains the inventory donut chart with a categorical legend.

### Recent Rentals Table
A large card containing a status-filtered list of recent orders. Each row displays the Order ID, Customer (with avatar), Gear, Date, Total, and a Status Badge. It includes a toolbar for search and filtering.

### Bottom Promotion
A full-width banner at the bottom of the main content area with a soft green background, used for maintenance reminders and a quick link to check inventory.

## Motion & Interaction
- **Hover States**: Buttons and links use a brightness filter (0.96) and color transitions (0.2s) to provide tactile feedback.
- **Modals**: Utilize the native `<dialog>` behavior for opening/closing.
- **Scrolling**: Smooth scroll behavior is implemented for internal hash navigation.
- **Filtering**: Instant visibility toggling for table rows based on search input or tab selection.

## Do's and Don'ts
- **Do**: Maintain the 1.5 line height for readability in high-density data views.
- **Do**: Use the forest green brand color for primary calls to action.
- **Don't**: Use heavy box shadows on standard dashboard cards; keep them flat with borders.
- **Don't**: Remove the custom circular avatars in the table view as they provide visual anchor points for rows.

## Accessibility
- **Aria Labels**: Navigation, search inputs, and icon-only buttons include `aria-label` attributes.
- **Roles**: Tables and groups use appropriate `role="group"` or `role="img"` designations.
- **Contrast**: High-contrast text colors (#27272a) are used against light backgrounds.
- **Focus**: Native focus indicators are complemented by structured labels for all form inputs within dialogs.

## Assets
1. `other`: https://cdn.tailwindcss.com
2. `other`: ?page=dashboard
3. `other`: ?page=penyewaan
4. `other`: anchor.href, document.baseURI
5. `other`: document.baseURI
