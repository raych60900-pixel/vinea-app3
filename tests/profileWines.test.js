import test from "node:test";
import assert from "node:assert/strict";
import { INITIAL_RECORDS } from "../src/data/constants.js";
import { selectProfileWines } from "../src/data/profileWines.js";
import { selectCellarStats } from "../src/data/selectors.js";
import { createMemoryStorage, createVineaStorage } from "../src/services/storage.js";

const uid = "test-user";
const post = { id: "firestore-id", userId: uid, name: "Pinot", rating: 4 };
const empty = { records: [], cellarItems: [] };

function oldClient() {
  const memory = createMemoryStorage();
  const service = createVineaStorage(memory);
  service.readUserData(uid, { legacyRecords: INITIAL_RECORDS });
  service.savePost(uid, post);
  return memory;
}

test("new account starts with no samples and zero bottles", () => {
  const data = createVineaStorage(createMemoryStorage()).readUserData(uid);
  assert.deepEqual(data.records, []);
  assert.deepEqual(data.cellarItems, []);
  assert.deepEqual(selectProfileWines(uid, [], data), empty);
  assert.equal(selectCellarStats(data.cellarItems).owned, 0);
});

test("one post appears once even with old demo rows and a local copy", () => {
  const data = createVineaStorage(oldClient()).readUserData(uid);
  assert.equal(data.cellarItems.length, INITIAL_RECORDS.length + 1);
  const { records, cellarItems } = selectProfileWines(uid, [post], data);
  assert.deepEqual([...records, ...cellarItems].map(item => item.id), [post.id]);
  assert.equal(records[0].status, "finished");
});

test("edits replace old values without merging distinct posts with the same name", () => {
  const data = createVineaStorage(oldClient()).readUserData(uid);
  const edited = { ...post, name: "Gamay", rating: 3, photoUrl: "new.jpg" };
  const { records, cellarItems } = selectProfileWines(uid, [edited, { ...edited, id: "second" }], data);
  assert.deepEqual([...records, ...cellarItems].map(item => item.name), ["Gamay", "Gamay"]);
  assert.equal(records[0].rating, 3);
  assert.equal(records[0].image, "new.jpg");
});

test("deleting the last post stays empty after reopening storage", () => {
  const memory = oldClient();
  for (let i = 0; i < 2; i++) {
    const data = createVineaStorage(memory).readUserData(uid);
    assert.deepEqual(selectProfileWines(uid, [], data), empty);
  }
});

test("independent inventory survives deletion and stays scoped to its owner", () => {
  const service = createVineaStorage(oldClient());
  service.addToCellar(uid, { id: "a", name: "Red" }, { quantity: 2 });
  service.addToCellar(uid, { id: "b", name: "White" }, { status: "wishlist" });
  const data = service.readUserData(uid);
  const { cellarItems } = selectProfileWines(uid, [], data);
  assert.deepEqual(cellarItems.map(item => item.status), ["wishlist", "owned"]);
  assert.equal(selectCellarStats(cellarItems).owned, 2);
  assert.deepEqual(selectProfileWines("other", [post], data), empty);
});
