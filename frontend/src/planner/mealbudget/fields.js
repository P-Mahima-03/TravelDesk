export const fields = [
  {
    "key": "days",
    "label": "Travel days",
    "initial": 5,
    "min": 1,
    "max": 365,
    "integer": true
  },
  {
    "key": "people",
    "label": "Travellers",
    "initial": 2,
    "min": 1,
    "max": 1000,
    "integer": true
  },
  {
    "key": "breakfast",
    "label": "Breakfast per person",
    "initial": 150,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "lunch",
    "label": "Lunch per person",
    "initial": 250,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "dinner",
    "label": "Dinner per person",
    "initial": 350,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "snacks",
    "label": "Daily snacks per person",
    "initial": 100,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "included",
    "label": "Included breakfasts per traveller",
    "initial": 2,
    "min": 0,
    "max": 365,
    "integer": true
  },
  {
    "key": "reserve",
    "label": "Contingency (%)",
    "initial": 10,
    "min": 0,
    "max": 100,
    "integer": false
  }
];
