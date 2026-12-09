export const fields = [
  {
    "key": "days",
    "label": "Trip days",
    "initial": 10,
    "min": 1,
    "max": 365,
    "integer": true
  },
  {
    "key": "people",
    "label": "Travellers",
    "initial": 2,
    "min": 1,
    "max": 100,
    "integer": true
  },
  {
    "key": "items",
    "label": "Clothing items per person per day",
    "initial": 3,
    "min": 1,
    "max": 30,
    "integer": true
  },
  {
    "key": "packed",
    "label": "Clean items packed in total",
    "initial": 18,
    "min": 0,
    "max": 10000,
    "integer": true
  },
  {
    "key": "capacity",
    "label": "Items per wash load",
    "initial": 12,
    "min": 1,
    "max": 100,
    "integer": true
  },
  {
    "key": "wash",
    "label": "Self-service wash cost per load",
    "initial": 150,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "dry",
    "label": "Drying cost per load",
    "initial": 80,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "hotel",
    "label": "Hotel laundry cost per item",
    "initial": 60,
    "min": 0,
    "max": 100000,
    "integer": false
  }
];
