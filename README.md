# Elyon Real Estate — Sales Property Inventory Portal

## What this is
A working front-end MVP for an internal sales-consultant property inventory.

It lets consultants:
- Search properties by keyword.
- Filter by location, property type and status.
- Sort by price or name.
- Save properties to a shortlist.
- Open a property record.
- View an attached property video.
- Download site plans, brochures and other documents.
- Add new property records and upload cover images, videos and documents.

## Run it
Open `index.html` in a modern browser.

No server is required for this demo.

## Important limitation
The demo stores records and uploaded files in the current browser's local storage. That means:
- A property uploaded by one consultant is NOT automatically visible to another consultant.
- Clearing browser storage can remove the demo data.
- Large videos/documents are not suitable for localStorage.

## Recommended production version
For Elyon Real Estate's real multi-consultant portal, keep this interface but connect it to:
- Supabase/PostgreSQL for the property database.
- Supabase Storage or AWS S3 for images, videos, PDFs and other documents.
- Role-based authentication for Admin / Head of Sales / Sales Consultant.
- Private storage buckets with signed download URLs.
- Audit trail showing who uploaded/updated a property.
- Admin dashboard for availability, sold/reserved status and document management.
- Optional CRM integration.

Suggested production data structure:
Properties: id, name, location, type, status, price, bedrooms, bathrooms, developer, description, tags, created_at, updated_at
Assets: id, property_id, asset_type, file_name, storage_path, uploaded_by, created_at
Users: id, name, email, role
Favorites: user_id, property_id

## Suggested next-stage features
1. Consultant login.
2. Admin-only upload/edit/delete.
3. Bulk Excel/CSV property import.
4. Multiple photos per property with gallery.
5. Video library.
6. Property availability dashboard.
7. Download-all-property-pack button.
8. WhatsApp/share button for sending a property record to a client.
9. "Copy client link" for approved public property pages.
10. Analytics showing the most viewed properties and most downloaded documents.

The visual identity uses a premium dark navy / gold / white palette appropriate for Elyon Real Estate.
