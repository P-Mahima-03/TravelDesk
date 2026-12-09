export const fields = [
  {
    "key": "people",
    "label": "Passengers",
    "initial": 2,
    "min": 1,
    "max": 100,
    "integer": true
  },
  {
    "key": "crossings",
    "label": "Crossings",
    "initial": 2,
    "min": 1,
    "max": 50,
    "integer": true
  },
  {
    "key": "fare",
    "label": "Passenger fare per crossing",
    "initial": 450,
    "min": 0,
    "max": 1000000,
    "integer": false
  },
  {
    "key": "vehicle",
    "label": "Vehicle fee per crossing",
    "initial": 1200,
    "min": 0,
    "max": 1000000,
    "integer": false
  },
  {
    "key": "cabin",
    "label": "Cabin fee per crossing",
    "initial": 0,
    "min": 0,
    "max": 1000000,
    "integer": false
  },
  {
    "key": "fee",
    "label": "Booking fee",
    "initial": 100,
    "min": 0,
    "max": 1000000,
    "integer": false
  },
  {
    "key": "limit",
    "label": "Budget limit",
    "initial": 6000,
    "min": 0,
    "max": 100000000,
    "integer": false
  }
];
