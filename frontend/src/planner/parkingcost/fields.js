export const fields = [
  {
    "key": "hours",
    "label": "Parking hours per visit",
    "initial": 8,
    "min": 1,
    "max": 24,
    "integer": false
  },
  {
    "key": "visits",
    "label": "Parking visits",
    "initial": 3,
    "min": 1,
    "max": 365,
    "integer": true
  },
  {
    "key": "hourly",
    "label": "Hourly rate",
    "initial": 60,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "cap",
    "label": "Daily cap (0 means none)",
    "initial": 350,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "fixed",
    "label": "Alternative fixed rate per visit",
    "initial": 300,
    "min": 0,
    "max": 100000,
    "integer": false
  },
  {
    "key": "access",
    "label": "Alternative transport cost per visit",
    "initial": 80,
    "min": 0,
    "max": 100000,
    "integer": false
  }
];
