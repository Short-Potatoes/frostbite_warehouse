# Frostbite Warehouse

![Map of a cold delivery network with one delivery stopped](docs/images/cover.jpg)

Checks whether a day of cold deliveries can actually happen, before a single truck leaves.

Built by a team of three for the BUET CSE Fest 2026 hackathon.

## The problem

Milk, frozen meat and vaccines spoil if they get too warm. They travel from a producer to a warehouse, and then on to a shop or a hospital. A plan can look fine on paper and still fail:

- the warehouse on the way is too warm for the product
- the order is bigger than the truck route or the warehouse can hold
- the order is so small that no route will carry it

## The solution

A small server that stores the whole network (places, products, storage rooms, routes and orders) and answers two questions for any date:

1. **Is it cold enough?** Every ordered product must have a storage room on its way that keeps it at a safe temperature.
2. **Does it fit?** Every order must be big enough for a route to run, and small enough for the route and the warehouse.

If the answer is no, it says why.

## The thinking behind it

- **Bad data is stopped by the database itself.** A producer can only send to a warehouse, and a warehouse can only send to a shop or a hospital. PostgreSQL refuses any other route, so no part of the program can save one by mistake.
- **The checks do not save anything.** They only read the data and give an answer, so you can ask as often as you like.
- **It starts with one command.** The database and the server each run in their own Docker container.

## The results

The tests build a sample network of 9 places, 9 routes and 4 products, then check six different days:

| Day | Cold enough? | Does it fit? | What is wrong |
|---|---|---|---|
| 14 Jan | Yes | Yes | |
| 15 Jan | **No** | Yes | The South hub only has a fridge, and frozen meat needs a freezer |
| 16 Jan | Yes | Yes | |
| 17 Jan | Yes | **No** | The orders are bigger than the routes can carry |
| 18 Jan | Yes | **No** | The orders are bigger than the warehouse can hold |
| 19 Jan | Yes | **No** | The hospital's order is too small for any route |

All 60 tests pass.

## Run it

With [Docker](https://www.docker.com/products/docker-desktop/):

```bash
git clone https://github.com/Short-Potatoes/frostbite_warehouse.git
cd frostbite_warehouse
docker compose up --build
```

The server answers on `http://localhost:8000`. A new database is empty. To fill it with the sample network above, run the tests once while the containers are up:

```bash
cd server/backend
npm install
npm test
```

Then ask about a day:

```bash
curl -X POST http://localhost:8000/temps/validate \
  -H "Content-Type: application/json" -d '{"date": "2026-01-15"}'
```

```json
{
  "valid": false,
  "issues": ["Product Frozen Meat is temperature incompatible with storage at location South Distribution Hub for FreshMart Khulna"]
}
```

## What you can call

| Address | What it does |
|---|---|
| `GET` / `POST` `/locations` | List or add producers, warehouses, shops and hospitals |
| `GET` / `POST` `/products` | List or add products and their safe temperatures |
| `GET` / `POST` `/storage-units` | List or add storage rooms in a warehouse |
| `GET` / `POST` `/routes` | List or add routes between places |
| `GET` / `POST` `/demands` | List or add orders for a date |
| `POST` `/temps/validate` | Is everything cold enough on this date? |
| `POST` `/network/validate` | Do all orders fit on this date? |
| `GET` `/health` | Is the server connected to its database? |

## Where things are

```
server/      Express server and the tests
database/    Tables and rules (init.sql)
docs/        Design notes: how this could be split into microservices
```

## Limits

- The capacity check sends a whole order down the largest route. It does not split one order over several routes, so it can say no to a day that a smarter plan could manage.
- The first leg, from producer to warehouse, is not checked for capacity.

## Team

[Epshita Jahan](https://github.com/laurefindele-o-catto), [Khandoker Md Tanjinul Islam](https://github.com/Lucius-40) and [Pritom Biswas](https://github.com/Pritom2357).

A later version with a web page and automatic deployment is in [testing_devops](https://github.com/Pritom2357/testing_devops).
