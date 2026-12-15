# CAMPUS--HUB

Student library and campus store.

## Run in VS Code
1. File > Open Folder > choose this CampusHub folder.
2. Install the Live Server extension (Ctrl+Shift+X).
3. Run `npm start` in this project folder, then open http://localhost:3000.
   Keep the server running so every logged-in browser sees the same accounts, items, stock, and orders.

## Use
1. Register with your college name and details; the first account becomes the admin.
2. Log in and use the dashboard’s Home, Shop, Cart, and My details pages from the bottom navigation.
3. The admin uses the floating Add button to add books, notes and other items.
4. Students buy or rent items and see orders under My orders in the Shop page.

Shared data is saved on the server in `data/campushub.json`. Browser localStorage only caches the current
session and page data. For access from multiple computers, run this server on a reachable machine and open
the configured host and port from those computers.
