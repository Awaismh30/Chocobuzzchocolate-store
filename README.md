# Choco Buzz store: setup
1. Supabase: create a project, run `supabase.sql` once in the SQL Editor.
2. Authentication > URL Configuration: set Site URL to your Vercel URL. For Google login, enable the Google provider with a Google Cloud OAuth client.
3. Razorpay: get Test mode API keys.
4. Vercel: import this folder (preset "Other") and add environment variables:
   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (secret), RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET (secret). Deploy.
5. Sign up on the site, then run: `update profiles set is_admin=true where email='chocobuzzchocolate@gmail.com';`
6. Admin panel: log in as chocobuzzchocolate@gmail.com, open the menu, choose Admin panel.
7. Coupons: `insert into coupons(code,percent) values('WELCOME10',10);` (codes in capitals)

## Test before going live
Place a test payment, check it in the Admin panel, publish a status, confirm it shows under My account. Then switch to live keys.

## Known limits
- If a buyer pays and closes the page before confirmation, the order is hidden from admin. Compare with the Razorpay dashboard until a webhook is added.
- Stock is checked at order time, not reserved.

## Email (chocobuzzchocolate@gmail.com)
1. In that Google account turn on 2-Step Verification, then create an App password.
2. In Vercel add GMAIL_USER=chocobuzzchocolate@gmail.com and GMAIL_APP_PASSWORD (the 16 characters, no spaces). Redeploy.
Customers get an email on payment and on each status update. "Email all customers" sends to the first 100 accounts.

## UPI
Phones open UPI apps; desktop shows a UPI QR code. If the QR does not appear, ask Razorpay support to enable UPI QR on your account. Test both with live keys and a small amount.

## Admin dashboard and order tracking
1. Run `migration-admin.sql` once in the Supabase SQL Editor.
2. For Google sign-in on the admin page, add `https://YOUR-SITE/admin.html` under Authentication > URL Configuration > Redirect URLs.
3. Products, prices and stock are now edited in the Supabase Table Editor.

## Email codes, payment page and tracking
1. Run `migration-admin.sql`, then `migration-codes.sql`, in the Supabase SQL Editor.
2. Codes are sent with `GMAIL_USER` and `GMAIL_APP_PASSWORD` from Vercel.
3. Redeploy.

## Order Now, Order IDs and gift boxes
1. In the Supabase SQL Editor run `migration-orderid.sql`. **Do this before (or right when) you deploy**: order search and the success page use the new Order ID.
2. Run `migration-giftboxes.sql` (Birthday Gift Box ₹299, Anniversary Gift Box ₹399).
3. Redeploy. "Order Now" opens `/checkout.html`; buyers sign in there if they are not already signed in.

## Dark or White chocolate
Buyers pick Dark or White when they add to cart or order. The choice is shown in the item name in orders, emails and the admin panel.
If a chocolate or pack says "cannot be ordered online yet", run `migration-products.sql` in the Supabase SQL Editor.

## Delivery charge
₹50, free above ₹100 for Akola city PIN codes 444001 to 444007, free above ₹499 elsewhere (items total, before coupon).
The rule is in `src/lib.js` and `api/create-order.js`; change both together, then rebuild the site (see below).

## Checkout and PIN code lookup
`api/pincode.js` gets city, taluka and state from the free service api.postalpincode.in (no key needed). If it is down, buyers can still order; the area is just not shown or saved.

## Using your own SMTP service
Add these in Vercel (Settings, Environment Variables), then redeploy: `SMTP_HOST`, `SMTP_PORT` (587 or 465), `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (a sender address your service has verified).
Without `SMTP_HOST`, mail is sent through Gmail using `GMAIL_USER` and `GMAIL_APP_PASSWORD`.

## Emails the website sends
Sign-up, forgot-password and account-change codes; welcome; order confirmed; each status change; account change alerts; a new-order alert to the shop (`SHOP_EMAIL`, or `GMAIL_USER`); and offers from the admin panel.

### Razorpay webhook (do this once)
In the Razorpay Dashboard open Webhooks and add `https://YOUR-SITE/api/razorpay-webhook` with the events `payment.captured` and `order.paid`.
It confirms the order and emails the buyer even if they close the page right after paying.

## Admin, sign-in and Google (latest update)
- Run `migration-delete.sql` once so the admin can delete customer accounts (their orders are kept).
- Unpaid orders older than 24 hours show under "Order failed" in the admin panel.
- 3 wrong passwords lock that email for 1 hour. "Forgot password" lifts the lock.
- Google: set `GOOGLE_CLIENT_ID` in Vercel (the Web client ID already used in Supabase), add your site address under that client's "Authorized JavaScript origins", then redeploy.

## Password reset, saved addresses, discount
- "Forgot password" emails a code to the registered address.
- Run `migration-addresses.sql` once (adds "My address" and the address choice at checkout).
- Run `migration-discount.sql` once (shows delivery charge and discount % separately after payment).

## React and Tailwind design (previous look with frosted glass)
- The pages are written in React with Tailwind CSS. The source is in `src/`.
- `public/` holds the ready-built site, so Vercel needs no build step. Do not edit `public/app.js`, `public/app.css` or the `.html` files by hand.
- After changing anything in `src/`, run `npm install` once, then `npm run build:site`, and upload `src/` and `public/`.
- `public/shop.js` and `public/google.js` are no longer used. Delete them from your repository.
- No new SQL files or environment variables are needed for this update.
