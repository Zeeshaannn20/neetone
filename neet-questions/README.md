# NEET Questions — drop your JSON files here

Add one or more `.json` files in this folder. Each file must be a **JSON array**
of question objects using the exact format below.

## Format

```json
[
  {
    "subject": "Physics",
    "chapter": "Electrostatics",
    "topic": "Coulomb's Law",
    "question": "Two point charges of +2 µC and +3 µC are placed 10 cm apart. Find the force between them.",
    "options": { "A": "5.4 N", "B": "10.8 N", "C": "2.7 N", "D": "1.35 N" },
    "answer": "A",
    "solution": "Using Coulomb's law F = k·q1·q2/r² ... = 5.4 N",
    "is_premium": false
  }
]
```

## Field reference

| Field        | Required | Notes                                                        |
|--------------|----------|-------------------------------------------------------------|
| `subject`    | yes      | `Physics`, `Chemistry`, or `Biology`                        |
| `chapter`    | no       | e.g. `Electrostatics` (used for weak-topic analysis)        |
| `topic`      | no       | e.g. `Coulomb's Law`                                         |
| `question`   | yes      | The question text                                           |
| `options`    | yes      | Object with keys `A`, `B`, `C`, `D`                          |
| `answer`     | yes      | One of `A` / `B` / `C` / `D` (the correct option key)       |
| `solution`   | no       | Explanation shown after the user answers                    |
| `is_premium` | no       | `true` locks the question behind a paid plan (default `false`) |

## Tips
- You can split questions across multiple files (e.g. `physics.json`,
  `chemistry-organic.json`) — they all get loaded.
- Keep `answer` consistent with one of the `options` keys.
- Make sure each file is valid JSON (no trailing commas).
