# BrewBay — demo coffee & tea store

Live URL: https://anuragdeol.github.io/brewbay-store/cart.html

A static e-commerce site for practising an Adobe Analytics implementation.
Launch (dev) embed is in the `<head>` of every page. `window.adobeDataLayer` is set up before Launch, so add the **Adobe Client Data Layer** extension in your Tags property.

## Data layer events (`adobeDataLayer.push`)
| event | where | key fields |
|---|---|---|
| pageView | every page | page.pageInfo.pageName, pageType, siteSection |
| productListView | home, shop | list.listName, product[] |
| search | shop with ?q= | search.term, search.results |
| productClick | product cards | list.listName, list.position, product[] |
| productView | product.html | product[] |
| cartOpen | first item added | eventInfo.location |
| addToCart / removeFromCart | buttons | product[] (productID, productName, category, price, quantity) |
| cartView | cart.html | cart.total, product[] |
| checkoutStart | checkout.html | cart.total, product[] |
| checkoutStep | form typing (1), submit (2) | checkout.step, stepName, paymentMethod |
| purchase | confirmation.html | transaction.orderID, revenue, currency (INR), paymentMethod, shippingCity; product[] |
| linkClick | header/footer nav | link.linkName, linkRegion |
| newsletterSignup | footer form | form.formName |

Purchase fires once per order (refresh does not repeat it). Demo only: nothing is charged.
