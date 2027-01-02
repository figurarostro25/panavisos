import { test } from "node:test";
import assert from "node:assert/strict";
import { activeListing, publicName, recommendations, companiesFromListings, isSafeHttpUrl } from "../lib/sellerPresentation.mjs";

const now = Date.parse("2027-01-01T00:00:00Z");
const item = (id, props = {}) => ({ id, slug:id, status:"active", user_id:"seller", category_id:"cat", province:"Panama", ...props });
test("recommendations exclude current, closed, expired and placeholders", () => {
  const listing = item("current");
  const pool = [listing, item("one"), item("sold",{status:"sold"}),item("expired",{expires_at:"2026-12-01"}),item("placeholder",{is_placeholder:true}),item("another",{user_id:"other"}),item("different",{user_id:"third",category_id:"other",province:"Colon"})];
  const result = recommendations(listing,pool,10,now);
  assert.deepEqual(result.sellerListings.map(x=>x.id),["one"]);
  assert.deepEqual(result.relatedListings.map(x=>x.id),["another","different"]);
});
test("unknown seller shows alternatives, not unrelated ads as same seller",() => {
  assert.equal(recommendations(item("current",{user_id:null}),[item("other",{user_id:null})],6,now).sellerListings.length,0);
});
test("company rail only contains active ads and deduplicates sellers",() => {
  const company = {name:"Example",enabled:true};
  const result=companiesFromListings([item("1",{company}),item("2",{company}),item("3",{company,status:"sold"}),item("4",{user_id:"other"}),item("5",{company,is_placeholder:true})],now);
  assert.equal(result.length,1);
  assert.equal(result[0].count,2);
});
test("never exposes fallback account email as public name",()=> {
  assert.equal(publicName("person@example.test"),"Anunciante PanAvisos");
  assert.equal(publicName("Empresa Ejemplo"),"Empresa Ejemplo");
});
test("unsafe external URLs are not accepted",()=>{
  assert.equal(isSafeHttpUrl("javascript:alert(1)"),false);
  assert.equal(isSafeHttpUrl("https://name:password@example.com"),false);
  assert.equal(isSafeHttpUrl("https://example.com/logo.png"),true);
  assert.equal(activeListing(item("inactive",{status:"archived"}),now),false);
});
