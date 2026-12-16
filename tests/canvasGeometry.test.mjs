import test from "node:test";
import assert from "node:assert/strict";
import {
  alignElements,
  computeResizedRect,
  computeSmartGuides,
} from "../src/lib/canvasGeometry.js";

const rect = { x: 40, y: 30, width: 80, height: 40 };

test("computeResizedRect clamps a northwest resize without moving the opposite corner", () => {
  assert.deepEqual(computeResizedRect("nw", rect, 70, 39), {
    x: 104,
    y: 66,
    width: 16,
    height: 4,
  });
});

test("computeResizedRect keeps the aspect ratio for either dominant drag axis", () => {
  assert.deepEqual(computeResizedRect("nw", rect, -20, -4, true), {
    x: 20,
    y: 20,
    width: 100,
    height: 50,
  });
  assert.deepEqual(computeResizedRect("se", rect, 8, 15, true), {
    x: 40,
    y: 30,
    width: 110,
    height: 55,
  });
});

test("alignElements uses the canvas for one element and moves only unlocked selections", () => {
  const canvas = { width: 200, height: 100 };
  const small = { id: "small", x: 40, y: 12, width: 20, height: 16 };
  const wide = { id: "wide", x: 150, y: 27, width: 40, height: 16 };
  const locked = { id: "locked", x: 0, y: 0, width: 12, height: 18, locked: true };
  const other = { id: "other", x: 195, y: 4, width: 5, height: 10 };
  const elements = [small, wide, locked, other];

  assert.deepEqual(alignElements(elements, ["small"], "center-canvas", canvas), [
    { ...small, x: 90, y: 42 },
    wide,
    locked,
    other,
  ]);
  assert.deepEqual(
    alignElements(elements, ["small", "wide", "locked"], "center-h", canvas),
    [{ ...small, x: 105 }, { ...wide, x: 95 }, locked, other]
  );
});

test("computeSmartGuides snaps to a visible neighbor and ignores closer hidden edges", () => {
  const moving = { x: 36, y: 24, width: 25, height: 10 };
  const visible = { x: 65, y: 31, width: 30, height: 20 };
  const hidden = { x: 61, y: 34, width: 12, height: 12, visible: false };

  assert.deepEqual(
    computeSmartGuides(moving, [hidden, visible], { width: 200, height: 180 }),
    {
      snapDx: 4,
      snapDy: 2,
      guides: [{ axis: "x", pos: 65 }, { axis: "y", pos: 31 }],
    }
  );
});

test("computeSmartGuides includes the canvas center only within the snap threshold", () => {
  const moving = { x: 42, y: 12, width: 10, height: 7 };
  const canvas = { width: 110, height: 110 };

  assert.deepEqual(computeSmartGuides(moving, [], canvas, 3), {
    snapDx: 3,
    snapDy: 0,
    guides: [{ axis: "x", pos: 55 }],
  });
  assert.deepEqual(computeSmartGuides(moving, [], canvas, 2), {
    snapDx: 0,
    snapDy: 0,
    guides: [],
  });
});
