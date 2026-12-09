export const fields = [
  {
    "key": "days",
    "label": "Rental days",
    "initial": 4,
    "min": 1,
    "max": 365,
    "integer": true
  },
  {
    "key": "rate",
    "label": "Daily rental rate",
    "initial": 2200,
    "min": 0,
    "max": 1000000,
    "integer": false
  },
  {
    "key": "distance",
    "label": "Expected distance (km)",
    "initial": 500,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "included",
    "label": "Included distance per day (km)",
    "initial": 100,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "extra",
    "label": "Excess distance rate per km",
    "initial": 8,
    "min": 0,
    "max": 10000,
    "integer": false
  },
  {
    "key": "insurance",
    "label": "Daily protection charge",
    "initial": 350,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "fee",
    "label": "Fixed fees",
    "initial": 500,
    "min": 0,
    "max": 1000000,
    "integer": false
  },
  {
    "key": "deposit",
    "label": "Refundable deposit",
    "initial": 5000,
    "min": 0,
    "max": 1000000,
    "integer": false
  },
  {
    "key": "budget",
    "label": "Spending limit excluding deposit",
    "initial": 15000,
    "min": 0,
    "max": 100000000,
    "integer": false
  }
];
