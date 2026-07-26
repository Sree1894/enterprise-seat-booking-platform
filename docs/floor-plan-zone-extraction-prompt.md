# Floor-plan zone geometry extraction prompt

Upload the floor-plan image with the required zone clearly outlined or highlighted, then paste the complete prompt below.

---

## Prompt

You are an expert office floor-plan analyst. Analyze the attached 2D floor-plan image and extract only the area enclosed by the visible highlighted boundary.

The result will be used by an enterprise employee seat-booking application. Carefully inspect the image at full resolution before producing the result.

### Objective

Create a normalized geometry JSON representation of the highlighted zone. Detect the physical layout only. Do not assign real database seat IDs or invent seat codes.

### Analysis requirements

1. Use only the area inside the highlighted boundary.
2. Treat the highlighted area as a new local coordinate system:
   - Top-left of the highlighted area is `[0, 0]`.
   - Bottom-right is `[1, 1]`.
   - Every position and size must use decimal values between `0` and `1`.
3. Identify every desk/table pod.
4. Count the visible seat positions for each pod independently.
5. Do not assume all pods have the same number of rows.
6. Carefully distinguish:
   - Horizontal and vertical pods.
   - Single-sided and double-sided pods.
   - Three-seat and four-seat rows.
   - Missing seats or shortened tables.
   - Seats facing a room, wall or aisle.
7. Detect fixed features when visible:
   - Discussion rooms.
   - Collaboration areas.
   - Meeting rooms.
   - Server and storage rooms.
   - Cabins.
   - Planters.
   - Columns.
   - Walls and dividers.
   - Doors and entrances.
8. Preserve the approximate proportions, alignment and spacing shown in the image.
9. Do not include objects outside the highlighted boundary.
10. If an object is unclear, include a warning rather than silently guessing.

### Pod rules

For each pod:

- `orientation` must be `horizontal` or `vertical`.
- `rows` means the number of desk positions along one side of the table.
- `seatSides` must list only the sides that visibly contain seats:
  - A vertical double-sided pod normally uses `["left", "right"]`.
  - A vertical single-sided pod uses only `["left"]` or `["right"]`.
  - A horizontal double-sided pod normally uses `["top", "bottom"]`.
  - A horizontal single-sided pod uses only `["top"]` or `["bottom"]`.
- Total seat positions for a regular pod are:

```text
rows × number of seatSides
```

- Count irregular pods from the actual visible chairs.
- Use `seatStart` only as a generated sequential position number beginning at `1`. It is not a database seat code.

### Feature rules

Use a concise lowercase type, such as:

```text
discussion-room
collaboration
meeting-room
server-room
storage-room
cabin
planter
column
wall
divider
```

Do not classify a desk pod as a room or feature.

### JSON rules

- Return JSON only.
- Do not wrap the output in Markdown fences.
- Do not include commentary before or after the JSON.
- Use the exact property names shown below.
- All IDs must be stable lowercase kebab-case identifiers.
- All `position` and `size` arrays must contain exactly two numbers.
- Confidence values must be between `0` and `1`.
- `boundary.points` must describe the local zone boundary.
- Use an empty array when no entrances, features or warnings are detected.

### Required output structure

```json
{
  "schemaVersion": 1,
  "id": "zone-generated-id",
  "name": "Zone name visible in the image or Generated Zone",
  "context": {
    "source": "uploaded-highlighted-floor-plan",
    "coordinateSystem": "NORMALIZED_1"
  },
  "boundary": {
    "type": "polygon",
    "points": [
      [0.01, 0.01],
      [0.99, 0.01],
      [0.99, 0.99],
      [0.01, 0.99]
    ]
  },
  "entrances": [
    {
      "id": "entry-east-1",
      "edge": "right",
      "position": 0.25,
      "confidence": 0.9
    }
  ],
  "features": [
    {
      "id": "discussion-room-1",
      "type": "discussion-room",
      "label": "DISCUSSION ROOM",
      "position": [0.8, 0.05],
      "size": [0.18, 0.3],
      "confidence": 0.92
    }
  ],
  "pods": [
    {
      "id": "pod-1",
      "label": "POD 1",
      "position": [0.05, 0.08],
      "size": [0.25, 0.12],
      "orientation": "horizontal",
      "rows": 4,
      "seatSides": ["top", "bottom"],
      "seatStart": 1,
      "confidence": 0.95
    }
  ],
  "summary": {
    "pods": 1,
    "seatPositions": 8,
    "features": 1,
    "entrances": 1,
    "lowConfidenceObjects": 0
  },
  "warnings": []
}
```

### Final verification

Before returning the JSON:

1. Zoom into the highlighted area and recount every visible chair.
2. Verify each pod’s `rows` and `seatSides`.
3. Confirm that the sum of all generated pod seat positions equals `summary.seatPositions`.
4. Verify that shortened and single-sided pods were not converted into standard double-sided pods.
5. Confirm that no object outside the highlighted boundary was included.
6. Confirm that rooms, planters, columns and entrances do not overlap desk pods unless the source image clearly shows an overlap.
7. Confirm that every coordinate is between `0` and `1`.

If the highlight is unclear or part of the floor plan is unreadable, still return valid JSON and add a precise explanation to `warnings`.

---

## After receiving the JSON

In the Floor Map Designer:

1. Select the corresponding zone.
2. Open **Generate zone with AI**.
3. Paste the returned JSON into **AI geometry JSON**.
4. Review the plain-map preview and counts.
5. Correct any warned or visibly inaccurate pod.
6. Publish the geometry.
7. Open **Seats** mode to map database seats, positions and amenities.
