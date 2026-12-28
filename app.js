// Reload a BFCache return after a committed scanner addition.
window.addEventListener('pageshow', event => {
  try {
    if (sessionStorage.getItem('mtg-pocket.scannerCollectionChanged')) {
      sessionStorage.removeItem('mtg-pocket.scannerCollectionChanged');
      if (event.persisted) location.reload();
    }
  } catch {}
});
async function startMtgApp() {
const appStorage = await window.mtgStorage.ready;
const APP_VERSION = "v465";
const KEYS = { defaultCardLanguage: "mtg-pocket.defaultCardLanguage.v1", deckDisplayMode: "mtg-pocket.deckDisplayMode.v1", deckCardLayout: "mtg-pocket.deckCardLayout.v1", deckSameName: "mtg-pocket.deckSameName.v1", deckSortKeys: "mtg-pocket.deckSortKeys.v1", deckSortKeepLands: "mtg-pocket.deckSortKeepLands.v1", deckInUseOnly: "mtg-pocket.deckInUseOnly.v1", deckBrokenOnly: "mtg-pocket.deckBrokenOnly.v1", inUseCardGrouping: "mtg-pocket.inUseCardGrouping.v1", purchases: "mtg-pocket.purchases.v1", purchasePriceDisplay: "mtg-pocket.purchasePriceDisplay.v1", purchaseViewMode: "mtg-pocket.purchaseViewMode.v1", collection: "mtg-pocket.collection.v1", decks: "mtg-pocket.decks.v1", fx: "mtg-pocket.fx.v1", priceCache: "mtg-pocket.priceCache.v1", favoriteGroups: "mtg-pocket.favoriteGroups.v1", collectionViewMode: "mtg-pocket.collectionViewMode.v2", collectionPriceDisplayMode: "mtg-pocket.collectionPriceDisplayMode.v1", priceSourceMode: "mtg-pocket.priceSourceMode.v1", collectionSortStack: "mtg-pocket.collectionSortStack.v1", deckFormatFilter: "mtg-pocket.deckFormatFilter.v1", backgroundTheme: "mtg-pocket.backgroundTheme.v1", sets: "mtg-pocket.sets.v1", backupMeta: "mtg-pocket.backupMeta.v1", cardTrader: "mtg-pocket.cardTrader.v1", wisdomGuild: "mtg-pocket.wisdomGuild.v1", myEvents: "mtg-pocket.myEvents.v1", rotationCards: "mtg-pocket.rotationCards.v1" };
const DAY_MS = 24 * 60 * 60 * 1000;
// Saved user data that exists but cannot be read (broken JSON, or not a list where a list belongs). It is treated as
// empty on screen, but never saved over, so the original stays for recovery; restoring a backup (a forced save) clears it.
const GUARDED_DATA_KEYS = new Set([KEYS.collection, KEYS.decks, KEYS.purchases, KEYS.favoriteGroups, KEYS.myEvents]);
const unreadableKeys = new Set();
const VARIANT_RENDER_LIMIT = 80;
const COLLECTION_RENDER_LIMIT = 50;
const BACKGROUND_THEMES = window.mtgThemes.backgrounds;
const state = {
  purchases: read(KEYS.purchases, []),
  collection: read(KEYS.collection, []),
  decks: read(KEYS.decks, []),
  fx: read(KEYS.fx, { usdJpy: 0, updatedAt: 0, source: "" }),
  priceCache: read(KEYS.priceCache, {}),
  cardTrader: read(KEYS.cardTrader, { token: "", expansionMap: null, expansionMapUpdatedAt: 0, blueprintsBySet: {}, blueprintsUpdatedAt: {}, priceUpdatedAt: 0, lastError: "", lastStats: null, priceLanguageMode: "english-reference" }),
  wisdomGuild: read(KEYS.wisdomGuild, { priceUpdatedAt: 0, lastError: "", lastStats: null }),
  favoriteGroups: read(KEYS.favoriteGroups, []),
  myEvents: read(KEYS.myEvents, []),
  rotationCards: read(KEYS.rotationCards, {}),
  backupMeta: read(KEYS.backupMeta, { lastExportedAt: 0 }),
  searchResults: [],
  searchGroups: [],
  sets: read(KEYS.sets, []),
  selectedCard: null,
  cardVariants: [],
  collectionRenderLimit: COLLECTION_RENDER_LIMIT,
  collectionPageSize: ["50", "100", "all"].includes(appStorage.getItem("mtg-pocket.collectionPageSize")) ? appStorage.getItem("mtg-pocket.collectionPageSize") : "50",
  useScryfallPrices: true, // Scryfall is part of the fixed price order (v349); the old on/off setting is ignored.
  cardDialogMode: "collection",
  variantCache: new Map(),
  selectedOwnedId: null,
  // True when the card form's 仕様/状態/言語/保管場所 point at a lot that is not owned yet.
  selectedOwnedFormEmpty: false,
  collectionViewMode: appStorage.getItem(KEYS.collectionViewMode) || "hidden",
  collectionPriceDisplayMode: appStorage.getItem(KEYS.collectionPriceDisplayMode) || "total",
  priceSourceMode: appStorage.getItem(KEYS.priceSourceMode) || "manual-wisdom-cardtrader",
  collectionSortStack: read(KEYS.collectionSortStack, []),
  deckFormatFilter: appStorage.getItem(KEYS.deckFormatFilter) || "",
  deckInUseOnly: appStorage.getItem(KEYS.deckInUseOnly) === "1",
  deckBrokenOnly: appStorage.getItem(KEYS.deckBrokenOnly) === "1",
  // 使用中カード: "print" splits rows by print, Foil and language; "name" groups every printing of a card name.
  inUseCardGrouping: appStorage.getItem(KEYS.inUseCardGrouping) === "name" ? "name" : "print",
  defaultCardLanguage: appStorage.getItem(KEYS.defaultCardLanguage) === "ja" ? "ja" : "en",
  // "split": the deck screen shows Foil / non-Foil and each language as separate tiles. "merged": one tile per card.
  deckDisplayMode: appStorage.getItem(KEYS.deckDisplayMode) === "merged" ? "merged" : "split",
  deckCardLayout: ["stack", "list"].includes(appStorage.getItem(KEYS.deckCardLayout)) ? appStorage.getItem(KEYS.deckCardLayout) : "tile",
  deckSortKeys: read(KEYS.deckSortKeys, []),
  deckSortKeepLands: appStorage.getItem(KEYS.deckSortKeepLands) === "1",
  deckSameName: appStorage.getItem(KEYS.deckSameName) === "grouped" ? "grouped" : "separate",
  // Reference prices on the purchase tab: shown unless turned off in settings.
  purchasePriceDisplay: appStorage.getItem(KEYS.purchasePriceDisplay) === "hidden" ? "hidden" : "shown",
  // Purchase tab layout: "detail" cards (default) or "images" only, where a tap opens the card's actions.
  purchaseViewMode: appStorage.getItem(KEYS.purchaseViewMode) === "images" ? "images" : "detail",
  backgroundTheme: appStorage.getItem(KEYS.backgroundTheme) || "default",
  editingDeck: null,
  editingDeckEntry: null,
  deckMissingOpen: false,
  deckStatsOpen: false,
  deckSearchResults: [],
  deckEntryVariants: [],
  installPrompt: null,
};

window.addEventListener('mtg-scanner-collection-changed',async()=>{
 try{await appStorage.refreshItem(KEYS.collection);state.collection=read(KEYS.collection,[]);renderCollection();sessionStorage.removeItem('mtg-pocket.scannerCollectionChanged');}
 catch(e){showToast('所持カードの再表示に失敗しました。再読み込みしてください。');}
});
const setBrowser = { code: "", cards: [], visible: [], limit: 50, request: 0, loading: false };
let searchRequestId = 0;
let cardDialogRequestId = 0;
let searchRenderLimit = 50;
let deckDragState = null;
let suppressNextDeckCardClick = false;
let deckReorderMode = false;
let deckReorderSelection = null;
let deckListPressState = null;
let suppressNextDeckTileClick = false;
let deckListReorderMode = false;
let deckListReorderSelection = null;
let collectionPressState = null;
let suppressNextCollectionCardClick = false;
let collectionReorderMode = false;
let collectionReorderSelection = null;
let favoriteGroupRenameOpen = false;
let favoriteGroupManagerQuery = "";
let favoriteGroupManagerMode = "view";

const $ = selector => document.querySelector(selector);
const els = {
  totalCards: $("#totalCards"), uniqueCards: $("#uniqueCards"), collectionValue: $("#collectionValue"), priceStatus: $("#priceStatus"), cardSearch: $("#cardSearch"),
  searchButton: $("#searchButton"), clearSearchResults: $("#clearSearchResults"), searchStatus: $("#searchStatus"), searchResults: $("#searchResults"),

  searchMatch: $("#searchMatch"), searchColor: $("#searchColor"), searchMana: $("#searchMana"), searchType: $("#searchType"), searchSet: $("#searchSet"), searchSetIncludeExtras: $("#searchSetIncludeExtras"), clearSearchFilters: $("#clearSearchFilters"),
  collectionFilter: $("#collectionFilter"), collectionViewMode: $("#collectionViewMode"), collectionPriceDisplayMode: $("#collectionPriceDisplayMode"), openCollectionAdvanced: $("#openCollectionAdvanced"),
  collectionFilterDialog: $("#collectionFilterDialog"), closeCollectionAdvanced: $("#closeCollectionAdvanced"), collectionFilterSummary: $("#collectionFilterSummary"), collectionColor: $("#collectionColor"),
  collectionMana: $("#collectionMana"), collectionType: $("#collectionType"), collectionPriceFilter: $("#collectionPriceFilter"),
  collectionFavoritesOnly: $("#collectionFavoritesOnly"), collectionFavoriteGroup: $("#collectionFavoriteGroup"),



  resetCollectionSort: $("#resetCollectionSort"), collectionSortStatus: $("#collectionSortStatus"),
  clearCollectionFilters: $("#clearCollectionFilters"), collectionList: $("#collectionList"), deckFormatFilter: $("#deckFormatFilter"), deckList: $("#deckList"), deckImportInput: $("#deckImportInput"),
  cardDialog: $("#cardDialog"), cardPreview: $("#cardPreview"), cardQuantity: $("#cardQuantity"),
  cardVariants: $("#cardVariants"), variantFilter: $("#variantFilter"), variantSetQuery: $("#variantSetQuery"), variantCount: $("#variantCount"),
  decrementQuantity: $("#decrementQuantity"), incrementQuantity: $("#incrementQuantity"),
  cardCondition: $("#cardCondition"), cardFinish: $("#cardFinish"), cardLanguage: $("#cardLanguage"),
  cardLocation: $("#cardLocation"), addCardButton: $("#addCardButton"), addCardToDeckButton: $("#addCardToDeckButton"),
  cardActionStatus: $("#cardActionStatus"), manualPricePanel: $("#manualPricePanel"), manualPriceInput: $("#manualPriceInput"), saveManualPriceButton: $("#saveManualPriceButton"), clearManualPriceButton: $("#clearManualPriceButton"), purchasePriceInput: $("#purchasePriceInput"), savePurchasePriceButton: $("#savePurchasePriceButton"), clearPurchasePriceButton: $("#clearPurchasePriceButton"), cardPurchaseSummary: $("#cardPurchaseSummary"), collectionGain: $("#collectionGain"), deckDialog: $("#deckDialog"),
  cardDeckUsage: $("#cardDeckUsage"), cardDeckUsageSummary: $("#cardDeckUsageSummary"), cardDeckUsageList: $("#cardDeckUsageList"),
  favoriteCardButton: $("#favoriteCardButton"), refreshCardPriceButton: $("#refreshCardPriceButton"), deleteCardButton: $("#deleteCardButton"),
  favoriteGroupPanel: $("#favoriteGroupPanel"), favoriteGroupSummary: $("#favoriteGroupSummary"), newFavoriteGroupName: $("#newFavoriteGroupName"),
  createFavoriteGroupButton: $("#createFavoriteGroupButton"), manageFavoriteGroupsButton: $("#manageFavoriteGroupsButton"), favoriteGroupList: $("#favoriteGroupList"),
  favoriteGroupManagerDialog: $("#favoriteGroupManagerDialog"), closeFavoriteGroupManager: $("#closeFavoriteGroupManager"),
  manageFavoriteGroupSelect: $("#manageFavoriteGroupSelect"), toggleFavoriteGroupRename: $("#toggleFavoriteGroupRename"), toggleFavoriteGroupAdd: $("#toggleFavoriteGroupAdd"),
  manageFavoriteGroupName: $("#manageFavoriteGroupName"), saveFavoriteGroupName: $("#saveFavoriteGroupName"), manageFavoriteGroupSearch: $("#manageFavoriteGroupSearch"),
  deleteManagedFavoriteGroup: $("#deleteManagedFavoriteGroup"), manageFavoriteGroupStatus: $("#manageFavoriteGroupStatus"), manageFavoriteGroupCards: $("#manageFavoriteGroupCards"),
  deckName: $("#deckName"), deckFormat: $("#deckFormat"), deckCount: $("#deckCount"),
  deckTokenPanel: $("#deckTokenPanel"), deckTokenCount: $("#deckTokenCount"), deckTokenLanguage: $("#deckTokenLanguage"), deckTokenStatus: $("#deckTokenStatus"), deckTokenList: $("#deckTokenList"),
  deckExportPanel: $("#deckExportPanel"), deckExportFormat: $("#deckExportFormat"), deckExportMethod: $("#deckExportMethod"), deckExportPreview: $("#deckExportPreview"), deckExportButton: $("#deckExportButton"), deckExportStatus: $("#deckExportStatus"),
  deckMissing: $("#deckMissing"), deckStats: $("#deckStats"), deckMissingList: $("#deckMissingList"), deckDates: $("#deckDates"), deckMemo: $("#deckMemo"), deckCardFilter: $("#deckCardFilter"), deckSection: $("#deckSection"),
  openDeckOwnedAdd: $("#openDeckOwnedAdd"), openDeckSearchAdd: $("#openDeckSearchAdd"),
  deckOwnedAddDialog: $("#deckOwnedAddDialog"), deckSearchAddDialog: $("#deckSearchAddDialog"),
  openDeckOwnedAdvanced: $("#openDeckOwnedAdvanced"), deckOwnedAdvancedPanel: $("#deckOwnedAdvancedPanel"), deckOwnedFilterSummary: $("#deckOwnedFilterSummary"),
  deckOwnedColor: $("#deckOwnedColor"), deckOwnedMana: $("#deckOwnedMana"), deckOwnedType: $("#deckOwnedType"),
  deckOwnedFavoritesOnly: $("#deckOwnedFavoritesOnly"), deckOwnedFavoriteGroup: $("#deckOwnedFavoriteGroup"),
  clearDeckOwnedFilters: $("#clearDeckOwnedFilters"),
  deckOwnedAddStatus: $("#deckOwnedAddStatus"), deckCandidates: $("#deckCandidates"), deckGlobalSearch: $("#deckGlobalSearch"),
  deckGlobalSearchButton: $("#deckGlobalSearchButton"), deckGlobalSearchStatus: $("#deckGlobalSearchStatus"),
  deckSearchMatch: $("#deckSearchMatch"), deckSearchColor: $("#deckSearchColor"), deckSearchMana: $("#deckSearchMana"), deckSearchType: $("#deckSearchType"), deckSearchSet: $("#deckSearchSet"), deckSearchSetIncludeExtras: $("#deckSearchSetIncludeExtras"), clearDeckSearchFilters: $("#clearDeckSearchFilters"),
  deckGlobalSearchResults: $("#deckGlobalSearchResults"), deckCards: $("#deckCards"), duplicateDeckButton: $("#duplicateDeckButton"), deleteDeckButton: $("#deleteDeckButton"),



  deckEntryDialog: $("#deckEntryDialog"), deckEntryVariantDialog: $("#deckEntryVariantDialog"), deckEntryImage: $("#deckEntryImage"), openDeckEntryVariants: $("#openDeckEntryVariants"), deckEntrySet: $("#deckEntrySet"),
  deckEntryName: $("#deckEntryName"), deckEntryOwned: $("#deckEntryOwned"), addDeckEntryToCollection: $("#addDeckEntryToCollection"), deckEntryCollectionStatus: $("#deckEntryCollectionStatus"), deckEntrySection: $("#deckEntrySection"),
  deckEntryVariants: $("#deckEntryVariants"), deckEntryVariantFilter: $("#deckEntryVariantFilter"), deckEntryVariantSetQuery: $("#deckEntryVariantSetQuery"), deckEntryVariantCount: $("#deckEntryVariantCount"),
  deckEntryQuantity: $("#deckEntryQuantity"), decrementDeckEntry: $("#decrementDeckEntry"),
  incrementDeckEntry: $("#incrementDeckEntry"), moveDeckEntryUp: $("#moveDeckEntryUp"), moveDeckEntryDown: $("#moveDeckEntryDown"), removeDeckEntry: $("#removeDeckEntry"),
  mainDeckEntryQuantity: $("#mainDeckEntryQuantity"), sideDeckEntryQuantity: $("#sideDeckEntryQuantity"), commanderDeckEntryQuantity: $("#commanderDeckEntryQuantity"), maybeDeckEntryQuantity: $("#maybeDeckEntryQuantity"),
  decrementMainDeckEntry: $("#decrementMainDeckEntry"), incrementMainDeckEntry: $("#incrementMainDeckEntry"),
  decrementSideDeckEntry: $("#decrementSideDeckEntry"), incrementSideDeckEntry: $("#incrementSideDeckEntry"),
  decrementMaybeDeckEntry: $("#decrementMaybeDeckEntry"), incrementMaybeDeckEntry: $("#incrementMaybeDeckEntry"),
  decrementCommanderDeckEntry: $("#decrementCommanderDeckEntry"), incrementCommanderDeckEntry: $("#incrementCommanderDeckEntry"),
  reorderDeckCards: $("#reorderDeckCards"),
  usdJpyRate: $("#usdJpyRate"), saveFxButton: $("#saveFxButton"), fxHelp: $("#fxHelp"), priceSourceMode: $("#priceSourceMode"),
  refreshWisdomGuildPrices: $("#refreshWisdomGuildPrices"), wisdomGuildHelp: $("#wisdomGuildHelp"), wisdomGuildRunResultSummary: $("#wisdomGuildRunResultSummary"), wisdomGuildRunResultBody: $("#wisdomGuildRunResultBody"),
  cardTraderToken: $("#cardTraderToken"), saveCardTraderToken: $("#saveCardTraderToken"), refreshCardTraderPrices: $("#refreshCardTraderPrices"),
  clearCardTraderToken: $("#clearCardTraderToken"), cardTraderHelp: $("#cardTraderHelp"),  cardTraderPriceLanguageMode: $("#cardTraderPriceLanguageMode"), cardTraderRunResultSummary: $("#cardTraderRunResultSummary"), cardTraderRunResultBody: $("#cardTraderRunResultBody"),
  installButton: $("#installButton"), backupSummary: $("#backupSummary"), importInput: $("#importInput"), toast: $("#toast"),
  currentAppVersion: $("#currentAppVersion"), backgroundColorChoices: $("#backgroundColorChoices"), backgroundColorStatus: $("#backgroundColorStatus"),
};

if (els.currentAppVersion) els.currentAppVersion.textContent = APP_VERSION;
state.cardTrader = {
  token: "",
  expansionMap: null,
  expansionMapUpdatedAt: 0,
  blueprintsBySet: {},
  blueprintsUpdatedAt: {},
  priceUpdatedAt: 0,
  lastError: "",
  lastStats: null,
  priceLanguageMode: "english-reference",
  ...(state.cardTrader || {}),
};

function applyBackgroundTheme(themeKey = state.backgroundTheme, options = {}) {
  const key = Object.prototype.hasOwnProperty.call(BACKGROUND_THEMES, themeKey) ? themeKey : "default";
  const theme = BACKGROUND_THEMES[key];
  state.backgroundTheme = key;
  window.mtgThemes.apply(key);
  if (options.persist) appStorage.setItem(KEYS.backgroundTheme, key);
  if (els.backgroundColorChoices) {
    $("#backgroundSelectedLabel").textContent = theme.label;
    $("#backgroundSelectedSwatch").className = `background-swatch swatch-${key}`;
    els.backgroundColorChoices.querySelectorAll("[data-background-theme]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.backgroundTheme === key));
    });
  }
  if (els.backgroundColorStatus) els.backgroundColorStatus.textContent = `現在の背景色：${theme.label}`;
}

applyBackgroundTheme();

function read(key, fallback) {
  const raw = appStorage.getItem(key);
  if (raw === null || raw === undefined) return fallback;
  try {
    const value = JSON.parse(raw);
    if (value === null || value === undefined) return fallback;
    if (!Array.isArray(fallback) || Array.isArray(value)) { unreadableKeys.delete(key); return value; }
  } catch {}
  if (GUARDED_DATA_KEYS.has(key)) unreadableKeys.add(key);
  return fallback;
}
const UNREADABLE_LABELS = { [KEYS.collection]: "所持カード", [KEYS.decks]: "デッキ", [KEYS.purchases]: "購入予定", [KEYS.favoriteGroups]: "お気に入りグループ", [KEYS.myEvents]: "自分の予定" };
function warnUnreadableData() {
  if (!unreadableKeys.size) return;
  const names = [...unreadableKeys].map(key => UNREADABLE_LABELS[key] || key).join("・");
  window.mtgStorage.showDataWarning?.(`保存されている${names}のデータを読み込めませんでした。元のデータを上書きしないよう、この項目は保存を止めています。設定の「復元」でバックアップファイルを読み込んで元に戻してください。`);
}

async function persist(fields = ["collection", "decks", "fx", "priceCache", "cardTrader", "wisdomGuild", "favoriteGroups", "priceSourceMode"], options = {}) {
  try {
    // Most saves change one field: skip fields whose saved text is already identical instead of rewriting everything.
    const entries = fields.map(field => [KEYS[field], field === "priceSourceMode" ? priceSourceMode() : JSON.stringify(field === "priceCache" ? state.priceCache || {} : state[field])])
      .filter(([key, value]) => value !== appStorage.getItem(key))
      .filter(([key]) => options.force || !unreadableKeys.has(key));
    if (entries.length) await appStorage.writeBatch(entries, options);
    for (const [key] of entries) unreadableKeys.delete(key);
    return true;
  } catch (error) {
    if (error?.name !== "StorageConflictError") throw error;
    // The conflicting fields were reloaded by onconflict; still save this screen's other fields.
    const remaining = fields.filter(field => !error.keys.includes(KEYS[field]));
    if (remaining.length) await persist(remaining, options);
    return false;
  }
}

// Another screen (scanner, other tab) saved these keys first: show its data instead of overwriting it.
function reloadStoredFields(keys) {
  const fields = ["collection", "decks", "purchases", "fx", "priceCache", "cardTrader", "wisdomGuild", "favoriteGroups", "myEvents"].filter(field => keys.includes(KEYS[field]));
  for (const field of fields) state[field] = read(KEYS[field], state[field]);
  if (keys.includes(KEYS.priceSourceMode)) state.priceSourceMode = appStorage.getItem(KEYS.priceSourceMode) || state.priceSourceMode;
  if (fields.includes("collection") || fields.includes("favoriteGroups")) { normalizeFavoriteGroups(); renderFavoriteGroupOptions(); }
  renderCollection(); renderDecks(); renderPurchases(); renderBackupSummary(); updateCardTraderSettingsUi(); updateWisdomGuildSettingsUi();
  showToast("別の画面で保存された内容があったため、最新の内容を表示しました。この画面の直前の変更が反映されていない場合は、もう一度操作してください。", { sticky: true });
}
appStorage.onconflict = keys => reloadStoredFields(keys);

function uid() { return crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`; }
function esc(value) { return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;"); }
function normalizeFavoriteGroups() {
  state.favoriteGroups = Array.isArray(state.favoriteGroups) ? state.favoriteGroups
    .filter(group => group && String(group.name || "").trim())
    .map(group => ({ id: group.id || uid(), name: String(group.name).trim(), createdAt: group.createdAt || Date.now(), cardOrder: Array.isArray(group.cardOrder) ? group.cardOrder.map(String) : [] })) : [];
  state.collection.forEach(card => {
    card.favoriteGroupIds = Array.isArray(card.favoriteGroupIds) ? card.favoriteGroupIds.filter(id => state.favoriteGroups.some(group => group.id === id)) : [];
  });
  state.favoriteGroups.forEach(group => {
    const memberIds = new Set(state.collection.filter(card => card.favoriteGroupIds.includes(group.id)).map(card => card.id));
    group.cardOrder = group.cardOrder.filter(id => memberIds.has(id));
  });
}
function normalizeCollectionConditions() {
  let changed = false;
  state.collection.forEach(card => {
    const normalized = normalizeCardCondition(card.condition);
    if (card.condition !== normalized) {
      card.condition = normalized;
      changed = true;
    }
  });
  return changed;
}
function favoriteGroupNames(card) {
  const ids = Array.isArray(card?.favoriteGroupIds) ? card.favoriteGroupIds : [];
  return state.favoriteGroups.filter(group => ids.includes(group.id)).map(group => group.name);
}
function favoriteGroupMatch(card, groupId) {
  return !groupId || (Array.isArray(card.favoriteGroupIds) && card.favoriteGroupIds.includes(groupId));
}
function cardsInFavoriteGroup(group) {
  const members = state.collection.filter(card => Array.isArray(card.favoriteGroupIds) && card.favoriteGroupIds.includes(group.id));
  const order = Array.isArray(group.cardOrder) ? group.cardOrder : [];
  const orderIndex = new Map(order.map((id, index) => [id, index]));
  return members.sort((a, b) => {
    const ai = orderIndex.has(a.id) ? orderIndex.get(a.id) : Number.MAX_SAFE_INTEGER;
    const bi = orderIndex.has(b.id) ? orderIndex.get(b.id) : Number.MAX_SAFE_INTEGER;
    if (ai !== bi) return ai - bi;
    return nameOf(a).localeCompare(nameOf(b), "ja");
  });
}
function syncFavoriteGroupOrder(group) {
  if (!group) return;
  const memberIds = new Set(state.collection.filter(card => Array.isArray(card.favoriteGroupIds) && card.favoriteGroupIds.includes(group.id)).map(card => card.id));
  const existing = Array.isArray(group.cardOrder) ? group.cardOrder.filter(id => memberIds.has(id)) : [];
  const known = new Set(existing);
  const added = state.collection.filter(card => memberIds.has(card.id) && !known.has(card.id)).sort((a, b) => nameOf(a).localeCompare(nameOf(b), "ja")).map(card => card.id);
  group.cardOrder = [...existing, ...added];
}
function renderFavoriteGroupOptions() {
  const options = [`<option value="">すべて</option>`, ...state.favoriteGroups.map(group => `<option value="${esc(group.id)}">${esc(group.name)}</option>`)].join("");
  [els.collectionFavoriteGroup, els.deckOwnedFavoriteGroup].forEach(select => {
    if (!select) return;
    const value = select.value;
    select.innerHTML = options;
    select.value = state.favoriteGroups.some(group => group.id === value) ? value : "";
  });
}
function renderFavoriteGroupPanel() {
  const owned = selectedOwnedCard();
  const hidden = state.cardDialogMode === "deck" || !owned;
  if (!els.favoriteGroupPanel) return;
  els.favoriteGroupPanel.hidden = hidden;
  if (hidden) return;
  const ids = Array.isArray(owned.favoriteGroupIds) ? owned.favoriteGroupIds : [];
  if (els.favoriteGroupSummary) {
    els.favoriteGroupSummary.textContent = state.favoriteGroups.length
      ? `${ids.length}/${state.favoriteGroups.length}件`
      : "未作成";
  }
  if (!state.favoriteGroups.length) {
    els.favoriteGroupList.innerHTML = `<p class="muted">グループを作成すると、このカードを分類できます。</p>`;
    return;
  }
  els.favoriteGroupList.innerHTML = state.favoriteGroups.map(group => `
    <label class="favorite-group-item">
      <input type="checkbox" data-favorite-group-id="${esc(group.id)}" ${ids.includes(group.id) ? "checked" : ""}>
      <span>${esc(group.name)}</span>
      <button type="button" class="tiny delete-favorite-group" data-favorite-group-delete="${esc(group.id)}">削除</button>
    </label>
  `).join("");
  els.favoriteGroupList.querySelectorAll("[data-favorite-group-id]").forEach(input => input.addEventListener("change", () => {
    const id = input.dataset.favoriteGroupId;
    const group = state.favoriteGroups.find(item => item.id === id);
    owned.favoriteGroupIds = Array.isArray(owned.favoriteGroupIds) ? owned.favoriteGroupIds : [];
    if (input.checked) {
      owned.favoriteGroupIds = [...new Set([...owned.favoriteGroupIds, id])];
      if (group) {
        group.cardOrder = Array.isArray(group.cardOrder) ? group.cardOrder : [];
        if (!group.cardOrder.includes(owned.id)) group.cardOrder.push(owned.id);
      }
    } else {
      owned.favoriteGroupIds = owned.favoriteGroupIds.filter(groupId => groupId !== id);
      if (group) group.cardOrder = Array.isArray(group.cardOrder) ? group.cardOrder.filter(cardId => cardId !== owned.id) : [];
    }
    persist();
    renderCollection();
    if (state.editingDeck) renderDeckEditor();
    renderFavoriteGroupPanel();
  }));
  els.favoriteGroupList.querySelectorAll("[data-favorite-group-delete]").forEach(button => button.addEventListener("click", () => deleteFavoriteGroup(button.dataset.favoriteGroupDelete)));
}
function renderFavoriteGroupManager(preferredId = "") {
  if (!els.favoriteGroupManagerDialog) return;
  const selectedId = state.favoriteGroups.some(group => group.id === preferredId)
    ? preferredId
    : state.favoriteGroups.some(group => group.id === els.manageFavoriteGroupSelect?.value)
      ? els.manageFavoriteGroupSelect.value
      : state.favoriteGroups[0]?.id || "";
  const group = state.favoriteGroups.find(item => item.id === selectedId);
  if (els.manageFavoriteGroupSelect) {
    els.manageFavoriteGroupSelect.innerHTML = state.favoriteGroups.length
      ? state.favoriteGroups.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join("")
      : `<option value="">グループ未作成</option>`;
    els.manageFavoriteGroupSelect.value = selectedId;
    els.manageFavoriteGroupSelect.disabled = !group;
  }
  if (els.manageFavoriteGroupName) {
    els.manageFavoriteGroupName.value = group?.name || "";
    els.manageFavoriteGroupName.disabled = !group;
  }
  if (els.manageFavoriteGroupName?.parentElement) els.manageFavoriteGroupName.parentElement.hidden = !group || !favoriteGroupRenameOpen;
  if (els.toggleFavoriteGroupRename) {
    els.toggleFavoriteGroupRename.disabled = !group;
    els.toggleFavoriteGroupRename.textContent = favoriteGroupRenameOpen ? "名前変更を閉じる" : "名前を変更";
  }
  if (els.toggleFavoriteGroupAdd) {
    els.toggleFavoriteGroupAdd.disabled = !group;
    els.toggleFavoriteGroupAdd.textContent = favoriteGroupManagerMode === "add" ? "追加画面を閉じる" : "グループに追加する";
  }
  if (els.manageFavoriteGroupSearch) {
    els.manageFavoriteGroupSearch.hidden = favoriteGroupManagerMode !== "add";
    els.manageFavoriteGroupSearch.value = favoriteGroupManagerQuery;
    els.manageFavoriteGroupSearch.disabled = !group || !state.collection.length;
  }
  [els.saveFavoriteGroupName, els.deleteManagedFavoriteGroup].forEach(button => { if (button) button.disabled = !group; });
  if (!group) {
    if (els.manageFavoriteGroupStatus) els.manageFavoriteGroupStatus.textContent = "先にグループを作成してください。";
    if (els.manageFavoriteGroupCards) els.manageFavoriteGroupCards.innerHTML = `<div class="empty">カードを登録するグループがありません。</div>`;
    return;
  }
  syncFavoriteGroupOrder(group);
  const allCards = [...state.collection].sort((a, b) => nameOf(a).localeCompare(nameOf(b), "ja"));
  const memberCards = cardsInFavoriteGroup(group);
  if (favoriteGroupManagerMode !== "add") {
    if (els.manageFavoriteGroupStatus) els.manageFavoriteGroupStatus.textContent = `${memberCards.length}枚を登録中`;
    if (!memberCards.length) {
      els.manageFavoriteGroupCards.innerHTML = `<div class="empty">このグループにはまだカードがありません。「グループに追加する」からカードを選んでください。</div>`;
      return;
    }
    els.manageFavoriteGroupCards.innerHTML = memberCards.map((card, index) => `
      <div class="favorite-manage-card favorite-manage-card-view">
        <img ${localizedImageAttrs(card)} src="${esc(card.image)}" alt="" loading="lazy">
        <span><strong>${esc(nameOf(card))}</strong><small>${esc(card.set)} #${esc(card.collectorNumber)} ・ ${Number(card.quantity || 0)}枚</small></span>
        <span class="favorite-manage-card-actions">
          <button type="button" class="ghost" data-favorite-group-move="${esc(card.id)}" data-direction="-1" ${groupBySet || index === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="ghost" data-favorite-group-move="${esc(card.id)}" data-direction="1" ${index === memberCards.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="danger tiny" data-favorite-group-remove="${esc(card.id)}">解除</button>
        </span>
      </div>
    `).join("");
    els.manageFavoriteGroupCards.querySelectorAll("[data-favorite-group-move]").forEach(button => button.addEventListener("click", () => {
      const cardId = button.dataset.favoriteGroupMove;
      const direction = Number(button.dataset.direction || 0);
      const ids = memberCards.map(card => card.id);
      const from = ids.indexOf(cardId);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= ids.length) return;
      [ids[from], ids[to]] = [ids[to], ids[from]];
      group.cardOrder = ids;
      persist();
      renderFavoriteGroupManager(group.id);
    }));
    els.manageFavoriteGroupCards.querySelectorAll("[data-favorite-group-remove]").forEach(button => button.addEventListener("click", () => {
      const card = state.collection.find(item => item.id === button.dataset.favoriteGroupRemove);
      if (!card) return;
      card.favoriteGroupIds = Array.isArray(card.favoriteGroupIds) ? card.favoriteGroupIds.filter(id => id !== group.id) : [];
      group.cardOrder = Array.isArray(group.cardOrder) ? group.cardOrder.filter(id => id !== card.id) : [];
      persist();
      renderCollection();
      if (state.editingDeck) renderDeckEditor();
      renderFavoriteGroupPanel();
      renderFavoriteGroupManager(group.id);
    }));
    return;
  }
  const query = normalizeCardName(favoriteGroupManagerQuery);
  const cards = query ? allCards.filter(card => {
    const haystack = [
      nameOf(card), card.name, card.printedName, card.printed_name, card.jpName, card.set, card.collectorNumber, card.collector_number
    ].map(normalizeCardName).join(" ");
    return haystack.includes(query);
  }) : allCards;
  const checkedCount = allCards.filter(card => Array.isArray(card.favoriteGroupIds) && card.favoriteGroupIds.includes(group.id)).length;
  if (els.manageFavoriteGroupStatus) els.manageFavoriteGroupStatus.textContent = query
    ? `${checkedCount}/${allCards.length}枚を登録中・${cards.length}枚を表示`
    : `${checkedCount}/${allCards.length}枚を登録中`;
  if (!allCards.length) {
    els.manageFavoriteGroupCards.innerHTML = `<div class="empty">コレクションにカードがありません。</div>`;
    return;
  }
  if (!cards.length) {
    els.manageFavoriteGroupCards.innerHTML = `<div class="empty">条件に一致するカードがありません。</div>`;
    return;
  }
  els.manageFavoriteGroupCards.innerHTML = cards.map(card => {
    const ids = Array.isArray(card.favoriteGroupIds) ? card.favoriteGroupIds : [];
    return `
      <label class="favorite-manage-card">
        <input type="checkbox" data-manage-favorite-card="${esc(card.id)}" ${ids.includes(group.id) ? "checked" : ""}>
        <img ${localizedImageAttrs(card)} src="${esc(card.image)}" alt="" loading="lazy">
        <span><strong>${esc(nameOf(card))}</strong><small>${esc(card.set)} #${esc(card.collectorNumber)} · ×${Number(card.quantity || 0)}</small></span>
      </label>`;
  }).join("");
  els.manageFavoriteGroupCards.querySelectorAll("[data-manage-favorite-card]").forEach(input => input.addEventListener("change", () => {
    const card = state.collection.find(item => item.id === input.dataset.manageFavoriteCard);
    if (!card) return;
    card.favoriteGroupIds = Array.isArray(card.favoriteGroupIds) ? card.favoriteGroupIds : [];
    if (input.checked) {
      card.favoriteGroupIds = [...new Set([...card.favoriteGroupIds, group.id])];
      group.cardOrder = Array.isArray(group.cardOrder) ? group.cardOrder : [];
      if (!group.cardOrder.includes(card.id)) group.cardOrder.push(card.id);
    } else {
      card.favoriteGroupIds = card.favoriteGroupIds.filter(id => id !== group.id);
      group.cardOrder = Array.isArray(group.cardOrder) ? group.cardOrder.filter(id => id !== card.id) : [];
    }
    persist();
    renderCollection();
    if (state.editingDeck) renderDeckEditor();
    renderFavoriteGroupPanel();
    const newCount = state.collection.filter(item => Array.isArray(item.favoriteGroupIds) && item.favoriteGroupIds.includes(group.id)).length;
    if (els.manageFavoriteGroupStatus) els.manageFavoriteGroupStatus.textContent = `${newCount}/${state.collection.length}枚を登録中`;
  }));
}
function openFavoriteGroupManager() {
  if (!els.favoriteGroupManagerDialog) return;
  favoriteGroupRenameOpen = false;
  favoriteGroupManagerQuery = "";
  favoriteGroupManagerMode = "view";
  renderFavoriteGroupManager();
  els.favoriteGroupManagerDialog.showModal();
}
function saveManagedFavoriteGroupName() {
  const id = els.manageFavoriteGroupSelect?.value || "";
  const group = state.favoriteGroups.find(item => item.id === id);
  const name = els.manageFavoriteGroupName?.value.trim();
  if (!group || !name) { showToast("グループ名を入力してください"); return; }
  if (state.favoriteGroups.some(item => item.id !== id && item.name === name)) { showToast("同じ名前のグループがあります"); return; }
  group.name = name;
  persist();
  renderFavoriteGroupOptions();
  renderFavoriteGroupPanel();
  renderCollection();
  if (state.editingDeck) renderDeckEditor();
  favoriteGroupRenameOpen = false;
  renderFavoriteGroupManager(id);
  showToast("グループ名を変更しました");
}
function createFavoriteGroup() {
  const name = els.newFavoriteGroupName?.value.trim();
  if (!name) { showToast("グループ名を入力してください"); return; }
  if (state.favoriteGroups.some(group => group.name === name)) { showToast("同じ名前のグループがあります"); return; }
  state.favoriteGroups.push({ id: uid(), name, createdAt: Date.now(), cardOrder: [] });
  els.newFavoriteGroupName.value = "";
  persist();
  renderFavoriteGroupOptions();
  renderFavoriteGroupPanel();
  renderCollection();
  if (state.editingDeck) renderDeckEditor();
  showToast(`「${name}」を作成しました`);
}
function deleteFavoriteGroup(groupId) {
  const group = state.favoriteGroups.find(item => item.id === groupId);
  if (!group) return;
  if (!confirm(`お気に入りグループ「${group.name}」を削除しますか？\nカード自体は削除されません。`)) return;
  state.favoriteGroups = state.favoriteGroups.filter(item => item.id !== groupId);
  state.collection.forEach(card => {
    if (Array.isArray(card.favoriteGroupIds)) card.favoriteGroupIds = card.favoriteGroupIds.filter(id => id !== groupId);
  });
  persist();
  renderFavoriteGroupOptions();
  renderFavoriteGroupPanel();
  if (els.favoriteGroupManagerDialog?.open) renderFavoriteGroupManager();
  renderCollection();
  if (state.editingDeck) renderDeckEditor();
  showToast(`「${group.name}」を削除しました`);
}
normalizeFavoriteGroups();
function cardLanguage(card) { return String(card?.lang || card?.language || "").toLowerCase(); }
function isJapaneseCard(card) { return cardLanguage(card) === "ja"; }
function isEnglishCard(card) { return cardLanguage(card) === "en"; }
function cardScryfallId(card) { return card?._sourceScryfallId || card?.scryfallId || card?.id || ""; }
function shouldLocalizeDisplay(card) {
  if (isJapaneseCard(card) || card?._supplementalJpVariant) return true;
  if (card?._preferJpDisplay) return true;
  if (isEnglishCard(card)) return false;
  return Boolean(!card?.lang);
}
function prefersJapaneseDisplay(card) { return shouldLocalizeDisplay(card); }
function normalizeDisplayName(value) {
  const text = String(value || "").trim();
  if (!text.includes("//")) return text;
  // SP//dr is one name, not two faces.
  if (/SP\s*\/\/\s*dr(?![a-z])/i.test(text)) return text.replace(/SP\s*\/\/\s*dr/i, "SP//dr");
  const parts = text.split(/\s*\/\/\s*/).map(part => part.trim()).filter(Boolean);
  if (parts.length >= 2 && parts.length % 2 === 0) {
    const half = parts.length / 2;
    const left = parts.slice(0, half);
    const right = parts.slice(half);
    if (left.every((part, index) => part === right[index])) return left.join(" // ");
  }
  return parts.join(" // ");
}
function imageOf(card) {
  if (window.MtgCardImages) return window.MtgCardImages.displayImage(card);
  const canUseLocalizedImage = Boolean(card?._jpImageExact && isJapaneseCard(card));
  const nativeImage = card?.image_uris?.normal || card?.card_faces?.[0]?.image_uris?.normal || card?.image || "";
  const localizedImage = canUseLocalizedImage ? (card?.jpImage || card?.jpImages?.normal || "") : "";
  return localizedImage || nativeImage;
}
function localizedImageAttrs(card, face = 0) {
  if (!prefersJapaneseDisplay(card)) return '';
  const base = stampedBasePrint(card);
  // An index-only Japanese print already carries its Japanese picture (BRO #163 from Hareruya). Scryfall has no
  // Japanese record to look up, so the check would only add 「日本語画像は未取得です」 under the right picture.
  if (!face && !base && card._supplementalJpVariant && card._jpImageExact && card.jpImage) return '';
  const request={set:base?.set || card.set || card.setCode,number:base?.number || card.collector_number || card.collectorNumber,oracleId:card.oracle_id || card.oracleId || jpIndexForCard(card)?.oracleId || '',illustrationId:card.illustration_id || card.illustrationId || '',language:'ja',face,fallbackUrl:face?backImageOf(card):imageOf(card)};
  return `data-japanese-image="${esc(JSON.stringify(request))}"`;
}
// プロモスタンプ版: a card from a promo pack with the Planeswalker symbol stamped on the art. Scryfall files it apart from
// the regular card, as "p" + set and number + "p" (PEOE #201p for EOE #201), and in English only. All 2,597 stamped
// promo pack cards follow that pattern and no other promo does (checked 2026-12-27).
// プレリリース版: the same with "s" (PZNR #90s for ZNR #90), the regular card with a date stamped on the art.
function stampedBasePrint(card) {
  const set = String(card?.set || card?.setCode || "").toLowerCase(), number = String(card?.collector_number || card?.collectorNumber || "");
  return /^p[a-z0-9]{3,}$/.test(set) && /^\d+[ps]$/.test(number) ? { set: set.slice(1), number: number.slice(0, -1) } : null;
}
function stampName(card) {
  return !stampedBasePrint(card) ? "" : /s$/.test(card.collector_number || card.collectorNumber) ? "プレリリース" : "プロモスタンプ";
}
function stampBadge(card) {
  const name = stampName(card);
  return name ? `<span class="stamp-badge">${name === "プレリリース" ? "プレリ" : "プロモ"}</span>` : "";
}
function backImageOf(card) {
  if (window.MtgCardImages) return window.MtgCardImages.displayImage(card, 1);
  const canUseLocalizedImage = Boolean(card?._jpImageExact && isJapaneseCard(card));
  const nativeBackImage = card?.card_faces?.[1]?.image_uris?.normal || "";
  const localizedBackImage = canUseLocalizedImage ? (card?.jpImages?.back || "") : "";
  return localizedBackImage || nativeBackImage;
}
function typeOf(card) { return card.printed_type_line || card.printedTypeLine || card.type_line || card.typeLine || ""; }
function nameOf(card) {
  const name = normalizeDisplayName((prefersJapaneseDisplay(card) ? card.jpName : "") || card.printed_name || card.printedName || card.name || "名称不明");
  if (!prefersJapaneseDisplay(card)) return name;
  const indexed = preferredIndexedJapaneseName(card);
  // Copies saved before v460 may hold two translations joined as if they were faces.
  const oneFaced = card.name && !normalizeDisplayName(card.name).includes(" // ");
  if (oneFaced && isJapanese(indexed) && (name.includes(" // ") || JP_INDEX_BY_ORACLE_ID.get(card.oracle_id || card.oracleId)?.mainJaName)) return indexed;
  return localizeJapaneseFaceNames(indexed && scoreJapaneseDisplayName(indexed) > scoreJapaneseDisplayName(name) ? indexed : name);
}
function altNameOf(card) {
  const printed = normalizeDisplayName((prefersJapaneseDisplay(card) ? card.jpName : "") || card.printed_name || card.printedName);
  const englishName = normalizeDisplayName(card.name);
  return printed && englishName && printed !== englishName ? englishName : "";
}
// The languages MTG cards are printed in, by Scryfall's codes, with the one-letter mark used in tight spaces.
// "other" (その他) is no longer offered; lots saved with it before v413 keep it, since their real language is unknown.
const CARD_LANGUAGES = [["ja", "日本語", "日"], ["en", "英語", "英"], ["de", "ドイツ語", "独"], ["fr", "フランス語", "仏"], ["it", "イタリア語", "伊"], ["es", "スペイン語", "西"], ["pt", "ポルトガル語", "葡"], ["ru", "ロシア語", "露"], ["ko", "韓国語", "韓"], ["zhs", "中国語（簡体字）", "簡"], ["zht", "中国語（繁体字）", "繁"], ["ph", "ファイレクシア語", "ファ"]];
const CARD_LANGUAGE_LABELS = new Map(CARD_LANGUAGES.map(([code, label]) => [code, label]));
const CARD_LANGUAGE_MARKS = new Map(CARD_LANGUAGES.map(([code, , mark]) => [code, mark]));
function cardLanguageLabel(code) {
  return CARD_LANGUAGE_LABELS.get(code) || "その他";
}
function cardLanguageMark(code) {
  return CARD_LANGUAGE_MARKS.get(code) || "他";
}
// Sets the card form's language, adding a その他 choice only while a lot saved with an unknown language is shown.
function setCardLanguageSelect(value) {
  els.cardLanguage.querySelectorAll("option[data-unknown-language]").forEach(option => option.remove());
  if (value && !CARD_LANGUAGE_LABELS.has(value)) els.cardLanguage.insertAdjacentHTML("beforeend", `<option value="${esc(value)}" data-unknown-language>その他</option>`);
  els.cardLanguage.value = value || "en";
}
function displayLanguageLabel(card) {
  // A language chosen without its own printing on Scryfall is registered with the image of the printing shown.
  if (card?._chosenLanguage && !card._supplementalJpVariant && !card._reviewedJpImage && card.lang && card._chosenLanguage !== card.lang) return `${cardLanguageLabel(card._chosenLanguage)}（画像は${cardLanguageLabel(card.lang)}版）`;
  if (isJapaneseCard(card) && stampedBasePrint(card)) return "日本語";
  if (card?._supplementalJpVariant) return card?._jpImageExact ? "日本語名 / 日本語画像" : "日本語名 / 英語版画像";
  if (isJapaneseCard(card)) return "日本語";
  if (prefersJapaneseDisplay(card) && card?._jpImageExact) return "日本語名 / 日本語画像";
  if (prefersJapaneseDisplay(card) && card?.jpName) return card?.lang === "en" ? "日本語名 / 英語版" : "日本語名";
  return cardLanguageLabel(card?.lang);
}
function actualLanguageLabel(card) {
  if (card?._supplementalJpVariant && !card._jpImageExact && !stampedBasePrint(card)) return "日名";
  if (isJapaneseCard(card)) return "日";
  return cardLanguageMark(card?.lang);
}
function isJapanese(text) { return /[\u3040-\u30ff\u3400-\u9fff]/.test(text); }
function formatYen(value) { return new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(value); }
function formatDeckDate(value) { return value ? new Date(value).toLocaleDateString("ja-JP") : "-"; }
function formatDateTime(value) { return value ? new Date(value).toLocaleString("ja-JP", { dateStyle: "short", timeStyle: "short" }) : "未作成"; }
function backupFileStamp(value = new Date()) {
  const pad = number => String(number).padStart(2, "0");
  return `${value.getFullYear()}${pad(value.getMonth() + 1)}${pad(value.getDate())}-${pad(value.getHours())}${pad(value.getMinutes())}`;
}
function ensureDeckDates(deck) {
  if (!deck) return false;
  let changed = false;
  const now = Date.now();
  if (!deck.createdAt) { deck.createdAt = deck.updatedAt || now; changed = true; }
  if (!deck.updatedAt) { deck.updatedAt = deck.createdAt; changed = true; }
  return changed;
}
function priceCacheFinish(card) {
  if (card.finish === "foil" || card.finish === "etched") return card.finish;
  return cardIsFoilOnly(card) ? "foil" : "normal";
}

function priceCacheLanguage(card) {
  return cardTraderLanguageForCard(card) || card.language || "unknown";
}

function priceCacheKeyForCard(card, source = "cardtrader") {
  const identity = card.scryfallId || [card.set, card.collectorNumber, card.name].map(value => String(value || "").toLowerCase()).join(":");
  return [source, identity, priceCacheLanguage(card), normalizeCardCondition(card.condition), priceCacheFinish(card)].join("|");
}

function priceCacheEntryForCard(card, source = "cardtrader") {
  return state.priceCache?.[priceCacheKeyForCard(card, source)] || null;
}

function priceCacheEntryNeedsRefresh(cached, source = "cardtrader") {
  if (!cached) return true;
  if (source === "wisdom-guild" && cached.cacheVersion !== WISDOM_GUILD_PRICE_CACHE_VERSION) return true;
  return Date.now() - Number(cached.updatedAt || 0) > DAY_MS;
}

function priceCacheUpdatedAtForCard(card, source = "cardtrader") {
  const cached = priceCacheEntryForCard(card, source);
  return Number(cached?.updatedAt || 0);
}

// The order is fixed: the price you typed, the Japanese market (Wisdom Guild), Scryfall's US dollar price
// (the English printing's for Japanese cards), and CardTrader only while its token is set.
const PRICE_SOURCE_ORDER_NAME = "manual-wisdom-scryfall-cardtrader";
function priceSourceMode() {
  return PRICE_SOURCE_ORDER_NAME;
}

function priceSourceOrder() {
  return ["manual", "wisdom-guild", "scryfall", ...(cardTraderToken() ? ["cardtrader"] : [])];
}

// Only CardTrader's own dollar price remains as a last resort after the order above.
function usesUsdFallback() {
  return priceSourceOrder().includes("cardtrader");
}
// Foil-only printings are often stored as "normal": price them as foil, like the price cache key does.
function usdFinishOf(card) {
  return priceCacheFinish(card);
}
// Scryfall's dollar price saved on the card (fields CardTrader filled are CardTrader's, not Scryfall's).
function scryfallUsdOf(card) {
  const finish = usdFinishOf(card);
  const source = finish === "foil" ? card.priceUsdFoilSource : finish === "etched" ? card.priceUsdEtchedSource : card.priceUsdSource;
  const value = finish === "foil" ? card.priceUsdFoil : finish === "etched" ? card.priceUsdEtched : card.priceUsd;
  return source === "cardtrader" || value == null || value === "" ? null : Number(value);
}

function priceCacheJpyValue(card, source) {
  if (source === "scryfall") {
    const usd = scryfallUsdOf(card);
    return usd != null && state.fx?.usdJpy ? usd * state.fx.usdJpy : null;
  }
  const cached = priceCacheEntryForCard(card, source);
  if (!cached) return null;
  if (source === "cardtrader" && String(cached.currency || "").toUpperCase() === "JPY" && cached.cents != null && Number.isFinite(Number(cached.cents))) return Number(cached.cents);
  return cached.valueJpy != null ? Number(cached.valueJpy) : null;
}

function selectedPriceEntry(card) {
  for (const source of priceSourceOrder()) {
    const valueJpy = priceCacheJpyValue(card, source);
    if (valueJpy != null && Number.isFinite(valueJpy)) return { source, cached: priceCacheEntryForCard(card, source), valueJpy };
  }
  return null;
}

function selectedPriceUpdatedAtForCard(card) {
  const selected = selectedPriceEntry(card);
  if (selected?.source === "scryfall") return Number(card.englishPriceUpdatedAt || card.priceUpdatedAt || 0);
  if (selected?.cached?.updatedAt) return Number(selected.cached.updatedAt);
  if (priceSourceOrder().includes("cardtrader")) return cardTraderPriceUpdatedAtForCard(card);
  return 0;
}

function setPriceCacheEntry(card, source, entry) {
  state.priceCache = state.priceCache || {};
  state.priceCache[priceCacheKeyForCard(card, source)] = entry;
}

function deletePriceCacheEntry(card, source = "cardtrader") {
  if (!state.priceCache) return;
  delete state.priceCache[priceCacheKeyForCard(card, source)];
}

function deletePriceCacheBySource(source) {
  if (!state.priceCache) return;
  Object.keys(state.priceCache).forEach(key => {
    if (key.startsWith(`${source}|`)) delete state.priceCache[key];
  });
}

function clearCardTraderPriceFields(card) {
  deletePriceCacheEntry(card, "cardtrader");
  if (card.priceUsdSource === "cardtrader") { card.priceUsd = null; card.priceUsdSource = ""; }
  if (card.priceUsdFoilSource === "cardtrader") { card.priceUsdFoil = null; card.priceUsdFoilSource = ""; }
  if (card.priceUsdEtchedSource === "cardtrader") { card.priceUsdEtched = null; card.priceUsdEtchedSource = ""; }
}

function cardTraderPriceUpdatedAtForCard(card) {
  return Number(priceCacheEntryForCard(card, "cardtrader")?.updatedAt || card.cardTraderPriceUpdatedAt || 0);
}

function wisdomGuildPriceUpdatedAtForCard(card) {
  return priceCacheUpdatedAtForCard(card, "wisdom-guild");
}

function manualPriceUpdatedAtForCard(card) {
  return priceCacheUpdatedAtForCard(card, "manual");
}

// CardTrader's dollar price, used only while CardTrader is in use and it has no yen price.
function usdPriceOf(card) {
  if (!priceSourceOrder().includes("cardtrader")) return null;
  const cached = priceCacheEntryForCard(card, "cardtrader");
  if (cached?.valueUsd != null) return Number(cached.valueUsd);
  const finish = usdFinishOf(card);
  const source = finish === "foil" ? card.priceUsdFoilSource : finish === "etched" ? card.priceUsdEtchedSource : card.priceUsdSource;
  if (source !== "cardtrader") return null;
  const value = finish === "foil" ? card.priceUsdFoil : finish === "etched" ? card.priceUsdEtched : card.priceUsd;
  return value == null || value === "" ? null : Number(value);
}
function wisdomGuildJpyPriceOf(card) {
  return priceCacheJpyValue(card, "wisdom-guild");
}
function cardTraderJpyPriceOf(card) {
  return priceCacheJpyValue(card, "cardtrader");
}
function selectedPriceSource(card) {
  const selected = selectedPriceEntry(card);
  if (selected?.source) return selected.source;
  return usesUsdFallback() && usdPriceOf(card) != null ? "cardtrader" : "";
}
function selectedPriceUsesEnglish(card) {
  const source = selectedPriceSource(card);
  if (source === "cardtrader") {
    const cached = priceCacheEntryForCard(card, "cardtrader");
    if (cached?.source) return cached.usesEnglish === true;
  } else if (source !== "scryfall") return false;
  const finish = usdFinishOf(card);
  return finish === "foil" ? card.priceUsdFoilFromEnglish === true : finish === "etched" ? card.priceUsdEtchedFromEnglish === true : card.priceUsdFromEnglish === true;
}
function yenValueOf(card) {
  const selected = selectedPriceEntry(card);
  if (selected) return selected.valueJpy * Number(card.quantity || 0);
  if (!usesUsdFallback()) return null;
  const usd = usdPriceOf(card);
  return usd != null && state.fx.usdJpy ? usd * state.fx.usdJpy * Number(card.quantity || 0) : null;
}
function unitYenValueOf(card) { const value = yenValueOf(card); const quantity = Number(card.quantity || 0); return value != null && quantity > 0 ? value / quantity : null; }
// What was paid per card (yen), saved on the lot. A lot without one simply stays out of the totals.
function purchasePriceOf(card) {
  const price = card?.purchasePriceYen;
  return price == null || price === "" || !Number.isFinite(Number(price)) ? null : Number(price);
}
// Gain counts only lots with both a purchase price and a current price, so it never compares unlike totals.
function purchaseTotals(cards, valueOf) {
  const totals = { paid: 0, quantity: 0, comparedPaid: 0, comparedValue: 0, comparedQuantity: 0 };
  for (const card of cards) {
    const price = purchasePriceOf(card), quantity = Number(card.quantity || 0);
    if (price == null || quantity <= 0) continue;
    totals.paid += price * quantity;
    totals.quantity += quantity;
    const value = valueOf(card);
    if (value == null) continue;
    totals.comparedPaid += price * quantity;
    totals.comparedValue += value;
    totals.comparedQuantity += quantity;
  }
  totals.gain = totals.comparedValue - totals.comparedPaid;
  return totals;
}
function formatSignedYen(value) {
  const rounded = Math.round(value);
  return `${rounded > 0 ? "+" : rounded < 0 ? "−" : "±"}${formatYen(Math.abs(rounded))}`;
}
// Printings owned and their value per set. Every language, condition and finish of one number counts once.
function setProgressBySet(cards, valueOf) {
  const bySet = new Map();
  for (const card of cards) {
    if (!(Number(card.quantity || 0) > 0)) continue;
    const code = String(card.set || "").toLowerCase();
    if (!bySet.has(code)) bySet.set(code, { numbers: new Set(), value: 0 });
    const entry = bySet.get(code);
    entry.numbers.add(String(card.collectorNumber || ""));
    entry.value += valueOf(card) || 0;
  }
  return bySet;
}
function setCompletionPercent(owned, total) {
  return total > 0 ? Math.min(100, owned / total * 100) : null;
}
function setCompletionLabel(percent) {
  if (percent == null) return "";
  if (percent >= 100) return "100%";
  if (percent >= 1) return `${Math.floor(percent)}%`;
  return percent > 0 ? "1%未満" : "0%";
}

function collectionPriceDisplayValue(card) {
  return state.collectionPriceDisplayMode === "unit" ? unitYenValueOf(card) : yenValueOf(card);
}
function collectionPriceLabel(card, compact = false) {
  const value = collectionPriceDisplayValue(card);
  if (value == null) return compact ? "" : "参考価格なし";
  if (compact) return state.collectionPriceDisplayMode === "unit" ? `${formatYen(value)} / 枚` : formatYen(value);
  const source = selectedPriceSource(card);
  const prefix = source === "manual" ? "手動価格" : source === "wisdom-guild" ? "Wisdom Guild" : source === "cardtrader" ? (selectedPriceUsesEnglish(card) ? "CardTrader英語版参考" : "CardTrader") : source === "scryfall" ? (selectedPriceUsesEnglish(card) ? "Scryfall英語版参考" : "Scryfall参考") : selectedPriceUsesEnglish(card) ? "英語版参考" : "参考";
  return state.collectionPriceDisplayMode === "unit"
    ? `${prefix} ${formatYen(value)} / 枚`
    : `${prefix} ${formatYen(value)}`;
}

function cardPriceLabel(card) {
  const unit = unitYenValueOf(card);
  if (unit == null) return "参考価格なし";
  const selectedSource = selectedPriceSource(card);
  const source = selectedSource === "manual"
    ? "手動価格"
    : selectedSource === "wisdom-guild"
    ? "Wisdom Guild"
    : selectedSource === "cardtrader"
      ? selectedPriceUsesEnglish(card) ? "CardTrader英語版参考" : "CardTrader"
      : selectedSource === "scryfall" ? "Scryfall参考" : "参考";
  return `${source} ${formatYen(unit)} / 枚`;
}

function priceSourceDetailLabel(card) {
  const source = selectedPriceSource(card);
  const cached = source ? priceCacheEntryForCard(card, source) : null;
  if (source === "manual") return cached?.note || "手動入力";
  if (source !== "wisdom-guild" || !cached) return "";
  const stock = Number(cached.stock || 0) > 0 ? `在庫${cached.stock}枚` : "在庫なし";
  const condition = `取得元の状態：${cached.matchedCondition || "不明"}`;
  const fallback = cached.conditionFallback ? "状態参考" : "";
  return [cached.shop, cached.matchedSet || cached.set, cached.matchedLanguage || cached.language, condition, stock, fallback].filter(Boolean).join(" / ");
}
function updateCollectionPriceModeUi() {
  document.querySelectorAll("[data-collection-price-mode]").forEach(button => {
    const active = button.dataset.collectionPriceMode === state.collectionPriceDisplayMode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

const CARDTRADER_API_BASE = "https://api.cardtrader.com/api/v2";
const CARDTRADER_CACHE_MS = 7 * DAY_MS;
// Prices change slowly: the background refresh renews a price after a week, and opening a card renews it after a day.
const PRICE_AUTO_REFRESH_MS = 7 * DAY_MS;
const PRICE_OPEN_REFRESH_MS = DAY_MS;
// Wisdom Guild is read one card at a time through relay services, so the background refresh takes a few per session.
const WISDOM_GUILD_AUTO_BATCH = 30;
const PRICE_AUTO_REFRESH_DELAY_MS = 20000;
let cardTraderMarketplaceCache = new Map();
const cardTraderEnglishIdCache = new Map();

function cardTraderToken() {
  return String(state.cardTrader?.token || "").trim();
}

function cardTraderStatusText() {
  const mode = cardTraderPriceLanguageMode();
  const modeText = mode === "english-reference" ? "英語版を優先" : mode === "strict-card-language" ? "日本語版のみ" : "日本語版を優先";
  if (!cardTraderToken()) return `CardTrader未設定（価格の取得には使いません）。日本語版カードの価格：${modeText}`;
  const stats = state.cardTrader?.lastStats;
  const statsText = stats
    ? `対象${stats.candidates || 0}件 / 価格更新${stats.priced || 0}件 / 出品なし${stats.noProduct || 0}件 / 紐付けなし${stats.noBlueprint || 0}件${stats.failedGroups ? ` / 失敗${stats.failedGroups}件` : ""}${stats.groupsTotal ? ` / ${stats.groupsDone || 0}/${stats.groupsTotal}処理` : ""}`
    : "";
  if (stats?.inProgress) return `CardTrader価格を取得中です。日本語版カードの価格：${modeText}。${statsText}`;
  if (state.cardTrader?.lastError) return `CardTrader設定済み。日本語版カードの価格：${modeText}。直近の取得エラー：${state.cardTrader.lastError}${statsText ? `（${statsText}）` : ""}`;
  if (state.cardTrader?.priceUpdatedAt) return `CardTrader設定済み。日本語版カードの価格：${modeText}。最終価格取得：${new Date(state.cardTrader.priceUpdatedAt).toLocaleString("ja-JP")}${statsText ? `（${statsText}）` : ""}`;
  return `CardTrader設定済み。日本語版カードの価格：${modeText}。次回の価格更新で使用します。`;
}

function cardTraderRunResultTitle(stats) {
  if (!stats) return "最終実行結果：まだありません";
  const mode = stats.mode || "全量";
  const finished = stats.finishedAt ? new Date(stats.finishedAt).toLocaleString("ja-JP") : stats.inProgress ? "実行中" : "未完了";
  return `最終実行結果：${mode} / ${finished}`;
}

function cardTraderRunResultHtml(stats) {
  if (!stats) return `<p class="muted">まだ価格取得を実行していません。</p>`;
  const rows = [
    ["実行種別", stats.mode || "全量"],
    ["開始", stats.startedAt ? new Date(stats.startedAt).toLocaleString("ja-JP") : "-"],
    ["終了", stats.finishedAt ? new Date(stats.finishedAt).toLocaleString("ja-JP") : stats.inProgress ? "実行中" : "-"],
    ["対象", `${stats.candidates || 0}件`],
    ["価格更新", `${stats.priced || 0}件`],
    ["出品なし", `${stats.noProduct || 0}件`],
    ["紐付けなし", `${stats.noBlueprint || 0}件`],
    ["処理セット", `${stats.groupsDone || 0}/${stats.groupsTotal || 0}`],
  ];
  if (stats.failedGroups) rows.push(["失敗", `${stats.failedGroups}件`]);
  const exampleBlock = (title, values = []) => values.length
    ? `<div><b>${esc(title)}</b><ul>${values.slice(0, 8).map(value => `<li>${esc(value)}</li>`).join("")}</ul></div>`
    : "";
  return `
    <dl class="run-result-grid">${rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>
    <div class="run-result-examples">
      ${exampleBlock("更新したカード", stats.pricedExamples)}
      ${exampleBlock("一致する出品なし", stats.noProductExamples)}
      ${exampleBlock("カード版と紐付け不可", stats.noBlueprintExamples)}
      ${exampleBlock("エラー", stats.errorExamples)}
    </div>
  `;
}

function updateCardTraderSettingsUi() {
  if (els.cardTraderToken && document.activeElement !== els.cardTraderToken) {
    const currentValue = String(els.cardTraderToken.value || "").trim();
    if (cardTraderToken() && (!currentValue || currentValue === "********")) els.cardTraderToken.value = "********";
    if (!cardTraderToken() && currentValue === "********") els.cardTraderToken.value = "";
  }
  if (els.cardTraderPriceLanguageMode) els.cardTraderPriceLanguageMode.value = cardTraderPriceLanguageMode();
  if (els.cardTraderHelp) els.cardTraderHelp.textContent = cardTraderStatusText();
  if (els.cardTraderRunResultSummary) els.cardTraderRunResultSummary.textContent = cardTraderRunResultTitle(state.cardTrader?.lastStats);
  if (els.cardTraderRunResultBody) els.cardTraderRunResultBody.innerHTML = cardTraderRunResultHtml(state.cardTrader?.lastStats);
}

function cardTraderPriceLanguageMode() {
  const mode = String(state.cardTrader?.priceLanguageMode || "english-reference");
  return ["english-reference", "prefer-card-language", "strict-card-language"].includes(mode) ? mode : "english-reference";
}

function cardTraderLanguageForCard(card) {
  if (card.language === "ja") return "jp";
  if (card.language === "en") return "en";
  return "";
}

function cardTraderPriceLanguagesForCard(card) {
  const primaryLanguage = cardTraderLanguageForCard(card);
  const mode = cardTraderPriceLanguageMode();
  if (!primaryLanguage) return [];
  if (mode === "strict-card-language") return [primaryLanguage];
  if (primaryLanguage !== "jp") return [primaryLanguage];
  return mode === "english-reference" ? ["en", "jp"] : ["jp", "en"];
}

// Wisdom Guild's own language codes (its price page's 言語 choices). Phyrexian has none there, so it looks up English.
const WISDOM_GUILD_LANGUAGES = { it: "ITA", fr: "FRA", de: "GER", zht: "CHI", zhs: "ZHO", ko: "KOR", es: "SPA", pt: "POR", ru: "RUS" };
function wisdomGuildLanguageForCard(card) {
  const language = String(card?.language || card?.lang || "").toLowerCase();
  if (["ja", "jp", "jpn", "japanese", "日本語", "日"].includes(language)) return "JPN";
  if (["en", "eng", "english", "英語", "英"].includes(language)) return "ENG";
  if (WISDOM_GUILD_LANGUAGES[language]) return WISDOM_GUILD_LANGUAGES[language];
  if (isJapanese(card?.printedName || card?.jpName || "")) return "JPN";
  return "ENG";
}

// Wisdom Guild files some printings under other set codes than Scryfall: the Japanese black-border
// Chronicles (BCHR) is CHR there, and the Japanese black-border Fourth Edition (4BB) is 4ED.
const WISDOM_GUILD_SET_CODES = { BCHR: "CHR", "4BB": "4ED" };
function wisdomGuildSetForCard(card) {
  const set = String(card?.set || "").toUpperCase();
  return WISDOM_GUILD_SET_CODES[set] || set;
}
// A "no listing" found under another set code (before that code was mapped) is looked up again.
function wisdomGuildNoListingOutdated(card, cached) {
  return cached?.noListing === true && (cached.wgSet || String(card?.set || "").toUpperCase()) !== wisdomGuildSetForCard(card);
}

function wisdomGuildConditionForCard(card) {
  return ({ NM: "NM", SP: "EX", MP: "VG", HP: "GD", Poor: "PR" })[normalizeCardCondition(card.condition)] || "NM";
}

function normalizeCardCondition(value) {
  const condition = String(value || "NM").trim();
  const upper = condition.toUpperCase();
  if (upper === "LP" || upper === "SP") return "SP";
  if (upper === "DMG" || upper === "POOR") return "Poor";
  if (["NM", "MP", "HP"].includes(upper)) return upper;
  return condition || "NM";
}

function cardTraderConditionForCard(card) {
  return ({
    NM: "Near Mint",
    SP: "Slightly Played",
    MP: "Moderately Played",
    HP: "Heavily Played",
    Poor: "Poor",
  })[normalizeCardCondition(card.condition)] || "";
}

// Foil / Etched marker for card images. A print that only exists in foil counts as foil, as prices do.
function cardFinishKind(card) {
  if (!card) return "";
  if (card.finish === "etched") return "etched";
  if (card.finish === "foil") return "foil";
  // An owned lot shows the 仕様 it was saved with, even on a print Scryfall lists as Foil-only (its data can be wrong,
  // e.g. the Japanese PW23 #8). Only a card with no 仕様 at all (a search result) falls back to the print's finishes.
  return !card.finish && cardIsFoilOnly(card) ? "foil" : "";
}
// The 仕様 a new lot of this print starts with: Foil for a Foil-only print, Etched for an Etched-only one.
function defaultCardFinish(card) {
  const finishes = Array.isArray(card?.finishes) ? card.finishes.map(value => String(value).toLowerCase()) : [];
  if (finishes.length === 1 && finishes[0] === "etched") return "etched";
  return card && cardIsFoilOnly(card) ? "foil" : "normal";
}

function cardFinishBadge(card) {
  const kind = cardFinishKind(card);
  return kind ? `<span class="finish-badge finish-${kind}">${kind === "foil" ? "Foil" : "Etched"}</span>` : "";
}

// Reserved List cards (reserved-list.js, built from Scryfall is:reserved). Saved lots never stored the flag, so the
// app's own list decides by oracle ID, then English name for old lots without one.
const RESERVED_LIST = Array.isArray(window.MTG_RESERVED_LIST) ? window.MTG_RESERVED_LIST : [];
const RESERVED_ORACLE_IDS = new Set(RESERVED_LIST.map(row => row[0]));
const RESERVED_NAMES = new Set(RESERVED_LIST.map(row => String(row[1]).toLowerCase()));
function isReservedCard(card) {
  if (!card) return false;
  if (card.reserved === true) return true;
  const oracleId = card.oracleId || card.oracle_id || "";
  if (oracleId) return RESERVED_ORACLE_IDS.has(oracleId);
  return RESERVED_NAMES.has(String(card.name || "").toLowerCase());
}
function reservedBadge(card) {
  return isReservedCard(card) ? '<span class="reserved-badge">再録禁止</span>' : "";
}

// 再録禁止一覧 (search tab): every Reserved List card in its first printing, grouped by expansion. The Japanese
// first printing (Mirage onward) gives the picture and name; the price is the English first printing's Scryfall USD.
// Saved for a week under its own key, which backups do not include.
// v2 (v408): the rows gained the separate Alpha, Beta, Unlimited and Revised groups.
const RESERVED_LIST_CACHE_KEY = "mtg-pocket.reservedListCache.v2";
const RESERVED_LIST_CACHE_MS = 7 * 24 * 60 * 60 * 1000;
// Expansions start folded; openSets keeps the ones opened while the dialog is redrawn (a name search opens all hits).
const reservedListView = { rows: null, fetchedAt: 0, loading: false, openSets: new Set() };
function reservedCardUsd(card) {
  const usd = Number(card?.prices?.usd || card?.prices?.usd_foil || card?.prices?.usd_etched || 0);
  return usd > 0 ? usd : null;
}
// Alpha, Beta, Unlimited and Revised each get their own group (v408): every Reserved List card printed there, with
// that printing's picture, price and owned copies. Other expansions keep one row per card, in its first printing.
const RESERVED_EARLY_SETS = new Set(["lea", "leb", "2ed", "3ed"]);
// Other cards whose first printing has no Scryfall price take the cheapest priced English printing instead, shown
// with its set code.
function reservedListRows(english, japanese, otherPrints = [], early = []) {
  const japaneseByOracle = new Map((japanese || []).filter(card => card.lang === "ja").map(card => [card.oracle_id, card]));
  const cheapest = new Map();
  for (const card of otherPrints || []) {
    // Collector's Edition, 30th Anniversary and gold-bordered copies are not the real card: they would show Black
    // Lotus at a CED price.
    if (card.set_type === "memorabilia" || card.oversized || ["gold", "silver"].includes(card.border_color)) continue;
    const usd = reservedCardUsd(card);
    if (usd != null && (!cheapest.has(card.oracle_id) || usd < cheapest.get(card.oracle_id).usd)) cheapest.set(card.oracle_id, { usd, set: String(card.set || "").toUpperCase() });
  }
  const seen = new Set(), seenEarly = new Set();
  const isEarly = card => RESERVED_EARLY_SETS.has(String(card.set || "").toLowerCase());
  const firsts = (english || []).filter(card => card.oracle_id && !isEarly(card) && !seen.has(card.oracle_id) && seen.add(card.oracle_id));
  const earlyRows = (early || []).filter(card => {
    const key = `${String(card.set || "").toLowerCase()}|${card.oracle_id}`;
    return card.oracle_id && isEarly(card) && !seenEarly.has(key) && seenEarly.add(key);
  });
  return [...firsts, ...earlyRows].map(card => {
    const perSet = isEarly(card);
    const ja = perSet ? null : japaneseByOracle.get(card.oracle_id);
    const own = reservedCardUsd(card), other = own == null && !perSet ? cheapest.get(card.oracle_id) : null;
    return {
      oracleId: card.oracle_id, name: card.name, jaName: ja?.printed_name || "", set: String(card.set || "").toLowerCase(), setName: card.set_name || "",
      releasedAt: card.released_at || "", number: String(card.collector_number || ""), id: card.id, jaId: ja?.id || "",
      // Many old Japanese records only carry Scryfall's "Localized Image Not Available" placeholder; those use the
      // app's Japanese picture lookup instead (English picture until it finds one).
      image: card.image_uris?.normal || card.card_faces?.[0]?.image_uris?.normal || "",
      jaImage: ja && !["placeholder", "missing"].includes(ja.image_status) ? (ja.image_uris?.normal || ja.card_faces?.[0]?.image_uris?.normal || "") : "",
      usd: own ?? other?.usd ?? null, priceSet: other?.set || "", perSet,
    };
  });
}
function reservedListGroups(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.set)) groups.set(row.set, { set: row.set, setName: row.setName, releasedAt: row.releasedAt, rows: [] });
    groups.get(row.set).rows.push(row);
  }
  return [...groups.values()]
    .sort((a, b) => a.releasedAt.localeCompare(b.releasedAt) || a.set.localeCompare(b.set))
    .map(group => ({ ...group, rows: group.rows.sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true })) }));
}
// Owned copies of each Reserved List card, in any printing, language or finish, under its oracle ID; and under
// "oracleId|set" for the copies of one expansion (the Alpha to Revised groups show those).
function reservedOwnedCounts(collection) {
  const idByName = new Map(RESERVED_LIST.map(row => [String(row[1]).toLowerCase(), row[0]]));
  const counts = new Map();
  for (const lot of collection || []) {
    const id = lot.oracleId || idByName.get(String(lot.name || "").toLowerCase());
    if (!id || !RESERVED_ORACLE_IDS.has(id)) continue;
    const quantity = Number(lot.quantity || 0), setKey = `${id}|${String(lot.set || "").toLowerCase()}`;
    counts.set(id, (counts.get(id) || 0) + quantity);
    counts.set(setKey, (counts.get(setKey) || 0) + quantity);
  }
  return counts;
}
// The owned Reserved List copies' worth, from each lot's own price in the collection (the same as 資産額 elsewhere).
function reservedOwnedValue(collection) {
  const idByName = new Map(RESERVED_LIST.map(row => [String(row[1]).toLowerCase(), row[0]]));
  let value = 0, copies = 0, unpriced = 0;
  for (const lot of collection || []) {
    const id = lot.oracleId || idByName.get(String(lot.name || "").toLowerCase());
    const quantity = Number(lot.quantity || 0);
    if (!id || !RESERVED_ORACLE_IDS.has(id) || quantity <= 0) continue;
    copies += quantity;
    const yen = yenValueOf(lot);
    if (yen == null) unpriced += quantity;
    else value += yen;
  }
  return { value: Math.round(value), copies, unpriced };
}
function renderReservedOwnedValue() {
  const { value, copies, unpriced } = reservedOwnedValue(state.collection);
  const line = $("#reservedListValue");
  line.hidden = !copies;
  line.textContent = copies ? `所持カードの資産額 ${formatYen(value)}（${copies}枚${unpriced ? `・うち価格なし ${unpriced}枚` : ""}）` : "";
}
function reservedListPrice(row) {
  if (row.usd == null) return "価格なし";
  const price = state.fx?.usdJpy ? formatYen(Math.round(row.usd * Number(state.fx.usdJpy))) : `$${row.usd.toFixed(2)}`;
  return row.priceSet ? `${price}（${row.priceSet}版）` : price;
}
function reservedRowOwned(row, owned) {
  return owned.get(row.perSet ? `${row.oracleId}|${row.set}` : row.oracleId) || 0;
}
function renderReservedList() {
  const rows = reservedListView.rows || [];
  const query = normalizeCardName($("#reservedListQuery").value || "");
  const owned = reservedOwnedCounts(state.collection);
  const matches = query ? rows.filter(row => [row.name, row.jaName].some(name => name && normalizeCardName(name).includes(query))) : rows;
  const groups = reservedListGroups(matches);
  const kinds = new Set(rows.map(row => row.oracleId)), ownedKinds = [...kinds].filter(id => owned.get(id)).length;
  if (rows.length) $("#reservedListStatus").textContent = `${kinds.size}種・所持 ${ownedKinds}種${query ? `・該当 ${new Set(matches.map(row => row.oracleId)).size}種` : ""}${state.fx?.usdJpy ? `・USD/JPY ${state.fx.usdJpy}` : "・為替未設定のためドル表示"}`;
  renderReservedOwnedValue();
  $("#reservedListSets").innerHTML = groups.map(group => {
    const ownedInSet = group.rows.filter(row => reservedRowOwned(row, owned)).length;
    const open = Boolean(query) || reservedListView.openSets.has(group.set);
    return `<details class="reserved-list-set" data-set="${esc(group.set)}"${open ? " open" : ""}><summary><span>${esc(setDisplayName({ code: group.set, name: group.setName }))}</span><small>${group.rows.length}種${ownedInSet ? `・所持 ${ownedInSet}種` : ""}</small></summary><div class="set-card-grid reserved-list-grid">${group.rows.map(row => {
    const count = reservedRowOwned(row, owned);
    const name = row.jaName || row.name;
    return `<button type="button" class="set-card reserved-list-card" data-reserved-id="${esc(row.jaId || row.id)}" aria-label="${esc(name)}の詳細を開く"><span class="set-card-image"><img ${row.jaId && !row.jaImage ? `data-japanese-image="${esc(JSON.stringify({ set: row.set, number: row.number, oracleId: row.oracleId, language: "ja", face: 0, fallbackUrl: row.image }))}"` : ""} src="${esc(row.jaImage || row.image)}" alt="${esc(name)}" loading="lazy" decoding="async">${count ? `<b>所持 ${count}</b>` : ""}</span><span class="reserved-list-name">${esc(name)}</span><span class="reserved-list-price">${esc(reservedListPrice(row))}</span></button>`;
  }).join("")}</div></details>`;
  }).join("") || (rows.length ? '<p class="muted">該当するカードはありません。</p>' : "");
}
async function loadReservedList(force = false) {
  if (reservedListView.loading) return;
  if (!reservedListView.rows) {
    try {
      const saved = JSON.parse(appStorage.getItem(RESERVED_LIST_CACHE_KEY) || "null");
      if (Array.isArray(saved?.rows) && saved.rows.length) Object.assign(reservedListView, { rows: saved.rows, fetchedAt: Number(saved.fetchedAt) || 0 });
    } catch {}
  }
  $("#retryReservedList").hidden = true;
  const fresh = reservedListView.rows && Date.now() - reservedListView.fetchedAt < RESERVED_LIST_CACHE_MS;
  if (reservedListView.rows) renderReservedList();
  if (fresh && !force) return;
  reservedListView.loading = true;
  if (!reservedListView.rows) $("#reservedListStatus").textContent = "Scryfallから再録禁止カードを取得中…";
  try {
    // The English and Japanese first printings and the Alpha to Revised printings load side by side; then only the
    // other cards without a first-printing price fetch their other printings.
    const [english, japanese, early] = await Promise.all([
      fetchAllScryfallSearch("is:reserved is:firstprint lang:en", { order: "released", dir: "asc" }),
      fetchAllScryfallSearch("is:reserved is:firstprint lang:ja", { order: "released", dir: "asc" }),
      fetchAllScryfallSearch("is:reserved (set:lea or set:leb or set:2ed or set:3ed) lang:en", { order: "released", dir: "asc" }),
    ]);
    const unpriced = english.ok ? english.data.data.filter(card => !RESERVED_EARLY_SETS.has(String(card.set || "").toLowerCase()) && reservedCardUsd(card) == null).map(card => card.oracle_id) : [];
    // Scryfall cuts a long query short (43 oracle IDs in one query reads as "unclosed parentheses"), so 15 per query.
    const otherPrints = [];
    for (let index = 0; index < unpriced.length; index += 15) {
      const chunk = unpriced.slice(index, index + 15);
      const result = await fetchAllScryfallSearch(`(${chunk.map(id => `oracleid:${id}`).join(" or ")}) lang:en`, { order: "released" });
      if (result.ok) otherPrints.push(...result.data.data);
    }
    if (!english.ok || !early.ok) {
      $("#reservedListStatus").textContent = reservedListView.rows ? "最新の一覧を取得できなかったため、保存済みの一覧を表示しています。" : (english.error?.details || "再録禁止一覧を取得できませんでした。");
      $("#retryReservedList").hidden = false;
      return;
    }
    const rows = reservedListRows(english.data.data, japanese?.ok ? japanese.data.data : [], otherPrints, early.data.data);
    Object.assign(reservedListView, { rows, fetchedAt: Date.now() });
    appStorage.setItem(RESERVED_LIST_CACHE_KEY, JSON.stringify({ fetchedAt: reservedListView.fetchedAt, rows }));
    if ($("#reservedListDialog").open) renderReservedList();
  } finally {
    reservedListView.loading = false;
  }
}
async function openReservedListCard(id, status = $("#reservedListStatus")) {
  const before = status.textContent;
  status.textContent = "カードを開いています…";
  const result = await fetchScryfallCardsByIds([id]);
  const found = result.ok ? result.data.data?.[0] : null;
  status.textContent = before;
  if (!found) { showToast("カードを開けませんでした。時間をおいて試してください。"); return; }
  const card = applyJpIndexToCards([{ ...found, _preferJpDisplay: found.lang === "ja" }])[0];
  // Like the expansion browser: open the printing that was tapped, not the search tab's 言語.
  openCardDialog(card, "set", ownedCardForVariant(card)?.id || null);
}

function cardFinishClass(card) {
  const kind = cardFinishKind(card);
  return kind ? `finish-card finish-card-${kind}` : "";
}

function cardFinishText(card) {
  const kind = cardFinishKind(card);
  return kind ? `<b class="finish-text finish-${kind}">${kind === "foil" ? "Foil" : "Etched"}</b>` : "通常";
}

function cardIsFoilOnly(card) {
  const finishes = Array.isArray(card.finishes) ? card.finishes.map(value => String(value).toLowerCase()) : [];
  if (finishes.length) return finishes.includes("foil") && !finishes.includes("nonfoil");
  return card.foil === true && card.nonfoil === false;
}

function cardTraderFoilForCard(card) {
  if (card.finish === "foil") return true;
  if (card.finish === "normal" && cardIsFoilOnly(card)) return true;
  if (card.finish === "normal") return false;
  return null;
}

function cardTraderPriceFresh(card) {
  const updatedAt = cardTraderPriceUpdatedAtForCard(card);
  return updatedAt && Date.now() - updatedAt < DAY_MS;
}

async function fetchCardTrader(path) {
  const token = cardTraderToken();
  if (!token) throw new Error("APIトークン未設定");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(`${CARDTRADER_API_BASE}${path}`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("CardTrader APIがタイムアウトしました");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function normalizeCardTraderName(value) {
  return String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function normalizeCardTraderCollectorNumber(value) {
  const normalized = String(value || "").toLowerCase().replace(/^#/, "").trim();
  return normalized.replace(/^0+(\d)/, "$1");
}

function cardTraderBlueprintCollectorNumbers(blueprint) {
  const props = blueprint.properties_hash || blueprint.fixed_properties || blueprint.properties || {};
  return [
    blueprint.collector_number,
    blueprint.collectorNumber,
    blueprint.number,
    props.collector_number,
    props.mtg_collector_number,
    props.number,
  ].map(normalizeCardTraderCollectorNumber).filter(Boolean);
}

const CARDTRADER_SET_ALIASES = {
  bchr: [
    { set: "chr", setName: "Chronicles" },
    { set: "bchr", setName: "Chronicles Foreign Black Border" },
  ],
  "4bb": [
    { set: "4ed", setName: "Fourth Edition" },
    { set: "4bb", setName: "Fourth Edition Foreign Black Border" },
  ],
  f17: [
    { set: "fnm", setName: "Friday Night Magic" },
    { set: "f17", setName: "Friday Night Magic 2017" },
  ],
  bab: [
    { set: "bab", setName: "Buy a Box" },
    { set: "pxbuy", setName: "Buy-a-Box Promos" },
  ],
};

const CARDTRADER_PRINTING_OVERRIDES = [
  {
    match: { set: "prm", name: "island", collectorNumber: "304" },
    lookup: { set: "UNH", setName: "Unhinged", collectorNumber: "137", language: "en" },
  },
  {
    match: { set: "prm", name: "plains", collectorNumber: "308" },
    lookup: { set: "UNH", setName: "Unhinged", collectorNumber: "136", language: "en" },
  },
  {
    match: { set: "prm", name: "swamp", collectorNumber: "310" },
    lookup: { set: "UNH", setName: "Unhinged", collectorNumber: "138", language: "en" },
  },
  {
    match: { set: "prm", name: "mountain", collectorNumber: "306" },
    lookup: { set: "UNH", setName: "Unhinged", collectorNumber: "139", language: "en" },
  },
  {
    match: { set: "prm", name: "forest", collectorNumber: "302" },
    lookup: { set: "UNH", setName: "Unhinged", collectorNumber: "140", language: "en" },
  },
  {
    match: { set: "pnph", name: "surgical extraction", collectorNumber: "74" },
    lookup: { set: "BAB", setName: "Buy a Box", collectorNumber: "74", language: "en" },
  },
];

function cardTraderSetCandidates(setCode, setName = "") {
  const normalizedSet = String(setCode || "").toLowerCase();
  const candidates = [{ set: normalizedSet, setName }];
  (CARDTRADER_SET_ALIASES[normalizedSet] || []).forEach(candidate => candidates.push(candidate));
  return candidates.filter((candidate, index, all) => {
    const key = `${candidate.set || ""}:${normalizeCardTraderName(candidate.setName)}`;
    return key !== ":" && all.findIndex(item => `${item.set || ""}:${normalizeCardTraderName(item.setName)}` === key) === index;
  });
}

function cardTraderLookupCard(card) {
  const set = String(card?.set || "").toLowerCase();
  const names = [nameOf(card), card?.name, card?.printedName, card?.printed_name].map(normalizeCardTraderName).filter(Boolean);
  const collectorNumber = normalizeCardTraderCollectorNumber(card?.collectorNumber);
  const override = CARDTRADER_PRINTING_OVERRIDES.find(entry => (
    (!entry.match.set || entry.match.set === set) &&
    (!entry.match.name || names.includes(entry.match.name)) &&
    (!entry.match.collectorNumber || normalizeCardTraderCollectorNumber(entry.match.collectorNumber) === collectorNumber)
  ));
  return override ? { ...card, ...override.lookup, cardTraderLookupOverride: true } : card;
}

async function cardTraderExpansionMap() {
  if (state.cardTrader.expansionMap?.__names && Date.now() - Number(state.cardTrader.expansionMapUpdatedAt || 0) < CARDTRADER_CACHE_MS) {
    return state.cardTrader.expansionMap;
  }
  const expansions = await fetchCardTrader("/expansions");
  const map = { __names: {} };
  (expansions || []).forEach(expansion => {
    if (Number(expansion.game_id) !== 1) return;
    const code = String(expansion.code || "").toLowerCase();
    if (code && !map[code]) map[code] = expansion.id;
    const nameKey = normalizeCardTraderName(expansion.name_en || expansion.name);
    if (nameKey && !map.__names[nameKey]) map.__names[nameKey] = expansion.id;
  });
  state.cardTrader.expansionMap = map;
  state.cardTrader.expansionMapUpdatedAt = Date.now();
  persist();
  return map;
}

async function cardTraderExpansionIdForSet(setCode, setName = "") {
  const expansionMap = await cardTraderExpansionMap();
  for (const candidate of cardTraderSetCandidates(setCode, setName)) {
    const normalizedSet = String(candidate.set || "").toLowerCase();
    const byCode = normalizedSet ? expansionMap[normalizedSet] : "";
    if (byCode) return byCode;
    const byName = expansionMap.__names?.[normalizeCardTraderName(candidate.setName)];
    if (byName) return byName;
  }
  return "";
}

async function cardTraderBlueprintsForSet(setCode, setName = "") {
  const normalizedSet = String(setCode || "").toLowerCase();
  if (!normalizedSet) return {};
  const expansionId = await cardTraderExpansionIdForSet(setCode, setName);
  if (!expansionId) return {};
  const cached = state.cardTrader.blueprintsBySet?.[normalizedSet];
  const cachedAt = state.cardTrader.blueprintsUpdatedAt?.[normalizedSet] || 0;
  if (cached?.__expansionId === expansionId && cached?.__schema === 2 && Date.now() - cachedAt < CARDTRADER_CACHE_MS) return cached;
  const blueprints = await fetchCardTrader(`/blueprints/export?expansion_id=${encodeURIComponent(expansionId)}`);
  const map = {};
  map.__names = {};
  map.__collectors = {};
  map.__expansionId = expansionId;
  map.__schema = 2;
  (blueprints || []).forEach(blueprint => {
    if (blueprint.scryfall_id) map[blueprint.scryfall_id] = blueprint.id;
    const nameKey = normalizeCardTraderName(blueprint.name);
    if (nameKey && !map.__names[nameKey]) map.__names[nameKey] = blueprint.id;
    cardTraderBlueprintCollectorNumbers(blueprint).forEach(number => {
      if (!map.__collectors[number]) map.__collectors[number] = blueprint.id;
    });
  });
  state.cardTrader.blueprintsBySet = state.cardTrader.blueprintsBySet || {};
  state.cardTrader.blueprintsUpdatedAt = state.cardTrader.blueprintsUpdatedAt || {};
  state.cardTrader.blueprintsBySet[normalizedSet] = map;
  state.cardTrader.blueprintsUpdatedAt[normalizedSet] = Date.now();
  pruneCardTraderBlueprints();
  await persist();
  return map;
}

// Expired set maps are fetched again anyway, so drop them, and keep at most the most recent sets.
const CARDTRADER_MAX_CACHED_SETS = 40;
function pruneCardTraderBlueprints(now = Date.now()) {
  const bySet = state.cardTrader.blueprintsBySet || {}, updatedAt = state.cardTrader.blueprintsUpdatedAt || {};
  const fresh = Object.keys(bySet).filter(set => now - (updatedAt[set] || 0) < CARDTRADER_CACHE_MS).sort((a, b) => (updatedAt[b] || 0) - (updatedAt[a] || 0));
  const keep = new Set(fresh.slice(0, CARDTRADER_MAX_CACHED_SETS));
  for (const set of Object.keys(bySet)) if (!keep.has(set)) delete bySet[set];
  for (const set of Object.keys(updatedAt)) if (!keep.has(set)) delete updatedAt[set];
}

async function ensureCardTraderScryfallId(card) {
  if (card.language !== "ja" || card.englishScryfallId || !card.set || !card.collectorNumber) return card.scryfallId;
  const key = `${String(card.set).toLowerCase()}:${card.collectorNumber}`;
  if (!cardTraderEnglishIdCache.has(key)) {
    cardTraderEnglishIdCache.set(key, fetch(`https://api.scryfall.com/cards/${encodeURIComponent(String(card.set).toLowerCase())}/${encodeURIComponent(card.collectorNumber)}/en`, {
      headers: { Accept: "application/json" },
    }).then(response => response.ok ? response.json() : null).catch(() => null));
  }
  const englishCard = await cardTraderEnglishIdCache.get(key);
  if (englishCard?.id) {
    card.englishScryfallId = englishCard.id;
    return englishCard.id;
  }
  return card.scryfallId;
}

async function cardTraderBlueprintIdForCard(card, blueprints) {
  if (blueprints[card.scryfallId]) return blueprints[card.scryfallId];
  const collectorId = blueprints.__collectors?.[normalizeCardTraderCollectorNumber(card.collectorNumber)];
  if (collectorId) return collectorId;
  const alternateId = await ensureCardTraderScryfallId(card);
  if (blueprints[alternateId]) return blueprints[alternateId];
  return blueprints.__names?.[normalizeCardTraderName(card.name)] || "";
}

async function cardTraderMarketplaceForSet(setCode, language, foil, setName = "") {
  const normalizedSet = String(setCode || "").toLowerCase();
  const expansionId = await cardTraderExpansionIdForSet(setCode, setName);
  if (!expansionId) return {};
  const key = `${expansionId}:all`;
  if (cardTraderMarketplaceCache.has(key)) return cardTraderMarketplaceCache.get(key);
  const query = new URLSearchParams({ expansion_id: String(expansionId) });
  const data = await fetchCardTrader(`/marketplace/products?${query}`);
  cardTraderMarketplaceCache.set(key, data || {});
  return data || {};
}

function priceAmountToUsd(price) {
  const cents = Number(price?.cents);
  const currency = String(price?.currency || "USD").toUpperCase();
  if (!Number.isFinite(cents)) return null;
  const zeroDecimalCurrencies = new Set(["BIF", "CLP", "DJF", "GNF", "ISK", "JPY", "KMF", "KRW", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"]);
  const amount = zeroDecimalCurrencies.has(currency) ? cents : cents / 100;
  if (currency === "USD") return amount;
  const rate = Number(state.fx?.rates?.[currency] || 0);
  return rate > 0 ? amount / rate : null;
}

function priceAmountToJpy(price) {
  const formattedJpy = parseCardTraderFormattedJpy(price?.formatted);
  if (formattedJpy != null) return formattedJpy;
  const cents = Number(price?.cents);
  const currency = String(price?.currency || "USD").toUpperCase();
  if (!Number.isFinite(cents)) return null;
  const zeroDecimalCurrencies = new Set(["BIF", "CLP", "DJF", "GNF", "ISK", "JPY", "KMF", "KRW", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"]);
  const amount = zeroDecimalCurrencies.has(currency) ? cents : cents / 100;
  if (currency === "JPY") return amount;
  if (currency === "USD") return state.fx?.usdJpy ? amount * Number(state.fx.usdJpy) : null;
  const usd = priceAmountToUsd(price);
  return usd != null && state.fx?.usdJpy ? usd * Number(state.fx.usdJpy) : null;
}

function cardTraderProductPrice(product) {
  const nested = product?.price && typeof product.price === "object" ? product.price : {};
  return {
    cents: nested.cents ?? product?.price_cents ?? null,
    currency: nested.currency ?? product?.price_currency ?? "",
    formatted: nested.formatted ?? product?.formatted_price ?? "",
  };
}

function parseCardTraderFormattedJpy(value) {
  const text = String(value || "").trim();
  if (!text || !/[¥￥]/.test(text)) return null;
  const normalized = text
    .replace(/[¥￥]/g, "")
    .replace(/\s/g, "")
    .replace(/,/g, "")
    .replace(/[^\d.-]/g, "");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : null;
}

const WISDOM_GUILD_PRICE_BASE = "https://wonder.wisdom-guild.net/price";
const WISDOM_GUILD_SEARCH_BASE = "https://wonder.wisdom-guild.net/search.php";
const WISDOM_GUILD_CORS_PROXY = "https://api.allorigins.win/raw?url=";
const WISDOM_GUILD_READER_PROXY = "https://r.jina.ai/http://r.jina.ai/http://";
const WISDOM_GUILD_PRICE_CACHE_VERSION = "wg-price-v3";

function wisdomGuildStatusText() {
  const stats = state.wisdomGuild?.lastStats;
  const statsText = stats
    ? `対象${stats.candidates || 0}件 / 価格更新${stats.priced || 0}件 / 出品なし${stats.noProduct || 0}件 / 取得失敗${stats.failed || 0}件${stats.inProgress ? ` / ${stats.done || 0}/${stats.candidates || 0}処理` : ""}`
    : "";
  if (stats?.inProgress) return `Wisdom Guild価格を取得中です。${statsText}`;
  if (state.wisdomGuild?.lastError) return `直近の取得エラー：${state.wisdomGuild.lastError}${statsText ? `（${statsText}）` : ""}`;
  if (state.wisdomGuild?.priceUpdatedAt) return `最終価格取得：${new Date(state.wisdomGuild.priceUpdatedAt).toLocaleString("ja-JP")}${statsText ? `（${statsText}）` : ""}`;
  return "国内ショップ価格を手動取得します。取得後はWisdom Guild価格を優先表示します。";
}

function wisdomGuildRunResultTitle(stats) {
  if (!stats) return "最終実行結果：まだありません";
  const finished = stats.finishedAt ? new Date(stats.finishedAt).toLocaleString("ja-JP") : stats.inProgress ? "実行中" : "未完了";
  return `最終実行結果：${stats.mode || "全量"} / ${finished}`;
}

function wisdomGuildRunResultHtml(stats) {
  if (!stats) return `<p class="muted">まだ価格取得を実行していません。</p>`;
  const examples = (label, items) => `<div><b>${label}</b>${items?.length ? `<ul>${items.map(item => `<li>${esc(item)}</li>`).join("")}</ul>` : `<p class="muted">なし</p>`}</div>`;
  return `
    <dl class="run-result-grid">
      <div><dt>対象</dt><dd>${stats.candidates || 0}件</dd></div>
      <div><dt>価格更新</dt><dd>${stats.priced || 0}件</dd></div>
      <div><dt>出品なし</dt><dd>${stats.noProduct || 0}件</dd></div>
      <div><dt>取得失敗</dt><dd>${stats.failed || 0}件</dd></div>
    </dl>
    <div class="run-result-examples">
      ${examples("更新例", stats.pricedExamples)}
      ${examples("出品なし", stats.noProductExamples)}
      ${examples("取得失敗", stats.errorExamples)}
    </div>
  `;
}

function updateWisdomGuildSettingsUi() {
  if (els.wisdomGuildHelp) els.wisdomGuildHelp.textContent = wisdomGuildStatusText();
  if (els.wisdomGuildRunResultSummary) els.wisdomGuildRunResultSummary.textContent = wisdomGuildRunResultTitle(state.wisdomGuild?.lastStats);
  if (els.wisdomGuildRunResultBody) els.wisdomGuildRunResultBody.innerHTML = wisdomGuildRunResultHtml(state.wisdomGuild?.lastStats);
}

function wisdomGuildSearchNames(card) {
  return [...new Set([card.printedName, card.jpName, card.name, nameOf(card)]
    .map(value => String(value || "").trim())
    .filter(Boolean))];
}

function wisdomGuildPriceNames(card) {
  return [...new Set([card.name, nameOf(card), card.printedName, card.jpName]
    .map(value => String(value || "").trim())
    .filter(Boolean))];
}

function wisdomGuildCardPath(cardName) {
  return encodeURIComponent(cardName).replace(/%20/g, "+");
}

function wisdomGuildSharedPriceParams(card, options = {}) {
  const params = new URLSearchParams();
  const lang = wisdomGuildLanguageForCard(card);
  if (lang) params.append("lang[]", lang);
  if (card.set) params.append("set[]", wisdomGuildSetForCard(card));
  if (options.stockOnly) params.set("stock_gt", "1");
  params.set("sort", "price");
  params.set("sort_op", "asc");
  params.set("limit", "1000");
  return params;
}

function wisdomGuildPriceUrl(card, cardName, options = {}) {
  const params = wisdomGuildSharedPriceParams(card, options);
  return `${WISDOM_GUILD_PRICE_BASE}/${wisdomGuildCardPath(cardName)}/?${params}`;
}

function wisdomGuildSearchUrl(card, cardName, options = {}) {
  const params = wisdomGuildSharedPriceParams(card, options);
  params.set("mode", "shop");
  params.set("card", cardName);
  return `${WISDOM_GUILD_SEARCH_BASE}?${params}`;
}

async function fetchWisdomGuildHtml(url) {
  const readerUrl = `${WISDOM_GUILD_READER_PROXY}${url}`;
  // On a price page with few listings the reader takes the sidebar for the main text and drops the price table,
  // so it is asked for the table itself. Search pages keep the reader's own choice.
  const readerHeaders = url.startsWith(WISDOM_GUILD_PRICE_BASE) ? { "x-target-selector": ".wg-wonder-price-table" } : undefined;
  const urls = [
    { label: "Reader", url: readerUrl, headers: readerHeaders },
    { label: "Wisdom Guild", url },
    { label: "AllOrigins", url: `${WISDOM_GUILD_CORS_PROXY}${encodeURIComponent(url)}` },
  ];
  const errors = [];
  for (const target of urls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(target.url, { signal: controller.signal, headers: target.headers });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      if (/MTG Pocket Library/.test(text) && !/Wisdom Guild|wonder\.wisdom-guild|Markdown Content:|wg-wonder-price-table/.test(text)) {
        errors.push(`${target.label}: アプリのオフラインページが返されました`);
        continue;
      }
      if (text) return text;
      errors.push(`${target.label}: 空のレスポンス`);
    } catch (error) {
      errors.push(`${target.label}: ${error?.name === "AbortError" ? "タイムアウト" : (error?.message || "取得失敗")}`);
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`Wisdom Guild価格を取得できませんでした（${errors.join(" / ")}）`);
}

function textFromMarkdownCell(value) {
  return String(value || "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeWisdomGuildCardName(value) {
  const text = String(value || "")
    .replace(/\+/g, "%20")
    .replace(/%27/gi, "'")
    .replace(/%E2%80%99/gi, "'");
  let decoded = text;
  try {
    decoded = decodeURIComponent(text);
  } catch {
    decoded = text.replace(/%20/g, " ");
  }
  return decoded
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function wisdomGuildExpectedCardNames(card) {
  return new Set([...wisdomGuildPriceNames(card), ...wisdomGuildSearchNames(card)].map(normalizeWisdomGuildCardName).filter(Boolean));
}

function wisdomGuildPriceLinkNames(value) {
  const names = [];
  const pattern = /wonder\.wisdom-guild\.net\/price\/([^)\s/?#]+)\/?/gi;
  let match = null;
  while ((match = pattern.exec(String(value || "")))) names.push(normalizeWisdomGuildCardName(match[1]));
  return names.filter(Boolean);
}

function wisdomGuildCellsMatchCard(cells, card) {
  const names = wisdomGuildPriceLinkNames(cells.join(" "));
  if (!names.length) return true;
  const expected = wisdomGuildExpectedCardNames(card);
  return names.some(name => expected.has(name));
}

function chooseWisdomGuildPriceRow(rows, card) {
  const targetCondition = wisdomGuildConditionForCard(card);
  const byLowPrice = (a, b) => a.price - b.price;
  const byHighPrice = (a, b) => b.price - a.price;
  const sameCondition = row => !targetCondition || !row.condition || row.condition === targetCondition;
  const inStock = rows.filter(row => row.stock > 0);
  const exactInStock = inStock.filter(sameCondition).sort(byLowPrice)[0];
  if (exactInStock) return { ...exactInStock, selection: "in-stock-low", conditionFallback: false };
  const anyInStock = inStock.sort(byLowPrice)[0];
  if (anyInStock) return { ...anyInStock, selection: "in-stock-low", conditionFallback: anyInStock.condition !== targetCondition };
  const exactNoStockHigh = rows.filter(sameCondition).sort(byHighPrice)[0];
  if (exactNoStockHigh) return { ...exactNoStockHigh, selection: "no-stock-high", conditionFallback: false };
  const noStockHigh = rows.sort(byHighPrice)[0];
  return noStockHigh ? { ...noStockHigh, selection: "no-stock-high", conditionFallback: noStockHigh.condition !== targetCondition } : null;
}

function parseWisdomGuildMarkdownRows(text, card) {
  const targetFoil = priceCacheFinish(card) === "foil";
  const targetLang = wisdomGuildLanguageForCard(card);
  const targetSet = wisdomGuildSetForCard(card);
  const priceCellIndex = cells => cells.findIndex(cell => {
    const text = textFromMarkdownCell(cell);
    return /^[\d,]+\s*円$/.test(text) || /^\*\*[\d,]+\*\*\s*円$/.test(String(cell || "").trim());
  });
  const readStock = value => {
    const text = textFromMarkdownCell(value);
    if (/なし/.test(text)) return 0;
    if (!/^\d+\s*枚$/.test(text)) return null;
    const stock = Number(text.replace(/[^\d]/g, ""));
    return Number.isFinite(stock) ? stock : null;
  };
  const rows = String(text || "")
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.startsWith("|"))
    .map(line => line.split("|").slice(1, -1).map(cell => cell.trim()))
    .filter(cells => {
      const normalizedCells = cells.map(textFromMarkdownCell);
      const isSeparator = normalizedCells.every(cell => /^-+$/.test(cell));
      const isHeader = normalizedCells[0] === "ショップ" && normalizedCells.includes("カード名") && normalizedCells.includes("価格");
      return cells.length >= 7 && !isSeparator && !isHeader;
    })
    .map(cells => {
      const priceIndex = priceCellIndex(cells);
      if (priceIndex < 0) return null;
      if (!wisdomGuildCellsMatchCard(cells.slice(0, priceIndex), card)) return null;
      const priceText = textFromMarkdownCell(cells[priceIndex]);
      if (!/^[\d,]+\s*円$/.test(priceText)) return null;
      const price = Number(priceText.replace(/[^\d]/g, ""));
      const set = textFromMarkdownCell(cells[priceIndex + 1]).toUpperCase();
      const lang = textFromMarkdownCell(cells[priceIndex + 2]).toUpperCase();
      const stock = readStock(cells[priceIndex + 3]);
      if (stock == null) return null;
      const foilCell = cells[priceIndex + 4] || "";
      const foil = /foil/i.test(`${foilCell} ${textFromMarkdownCell(foilCell)}`);
      const condition = textFromMarkdownCell(cells[priceIndex + 5]).toUpperCase();
      const shop = textFromMarkdownCell(cells.slice(0, priceIndex).join(" / ")).replace(/\/.+$/, "").trim();
      if (!Number.isFinite(price) || price <= 0) return null;
      if (targetSet && set !== targetSet) return null;
      if (targetLang && lang && lang !== targetLang) return null;
      if (condition && !/^[A-Z]{1,3}\+?$/.test(condition)) return null;
      if (targetFoil !== foil) return null;
      return { price, set, lang, stock: Number.isFinite(stock) ? stock : 0, condition, shop, foil };
    })
    .filter(Boolean);
  return chooseWisdomGuildPriceRow(rows, card);
}

function parseWisdomGuildCompactRows(text, card) {
  const targetFoil = priceCacheFinish(card) === "foil";
  const targetLang = wisdomGuildLanguageForCard(card);
  const targetSet = wisdomGuildSetForCard(card);
  const normalized = String(text || "").replace(/\r?\n/g, " ").replace(/\s+/g, " ");
  const pattern = /\[([^\]]+)\]\(http:\/\/wonder\.wisdom-guild\.net\/shop\/[^)]*\)\[([^\]]+)\]\(http:\/\/wonder\.wisdom-guild\.net\/price\/([^)/\s?#]+)\/?\)\*\*([\d,]+)\*\* 円\s*(.*?)\[売り場\]/g;
  const detailPattern = /^(?:(\S+)\s+)?(ENG|JPN|FRA|DEU|ITA|SPA|POR|RUS|KOR|CHS|CHT)\s+(なし|\d+\s*枚)\s*(?:!\[[^\]]*\]\([^)]+\)\s*)?([A-Z]{1,3}\+?)?\s*$/;
  const rows = [];
  let match = null;
  while ((match = pattern.exec(normalized))) {
    const expected = wisdomGuildExpectedCardNames(card);
    const linkedName = normalizeWisdomGuildCardName(match[3]);
    if (linkedName && !expected.has(linkedName)) continue;
    const details = String(match[5] || "").trim();
    const detail = details.match(detailPattern);
    if (!detail) continue;
    const price = Number(String(match[4] || "").replace(/[^\d]/g, ""));
    const set = String(detail[1] || "").trim().toUpperCase();
    const lang = String(detail[2] || "").trim().toUpperCase();
    const stockText = String(detail[3] || "").trim();
    const stock = /なし/.test(stockText) ? 0 : Number(stockText.replace(/[^\d]/g, ""));
    const condition = String(detail[4] || "").trim().toUpperCase();
    const segment = match[0] || "";
    const foil = /foil/i.test(segment);
    if (!Number.isFinite(price) || price <= 0) continue;
    if (targetSet && set !== targetSet) continue;
    if (targetLang && lang && lang !== targetLang) continue;
    if (targetFoil !== foil) continue;
    rows.push({ price, set, lang, stock: Number.isFinite(stock) ? stock : 0, condition, shop: textFromMarkdownCell(match[1]), foil });
  }
  return chooseWisdomGuildPriceRow(rows, card);
}

function parseWisdomGuildPriceRows(html, card) {
  if (/Markdown Content:|^\|/m.test(String(html || ""))) {
    return parseWisdomGuildMarkdownRows(html, card) || parseWisdomGuildCompactRows(html, card);
  }
  const document = new DOMParser().parseFromString(html, "text/html");
  const targetFoil = priceCacheFinish(card) === "foil";
  const targetLang = wisdomGuildLanguageForCard(card);
  const targetSet = wisdomGuildSetForCard(card);
  const rows = [...document.querySelectorAll(".wg-wonder-price-table tbody tr")]
    .map(row => {
      const cells = [...row.children].filter(cell => cell.tagName === "TD");
      if (cells.length < 9 || !row.querySelector(".shopname")) return null;
      const price = Number((cells[1]?.textContent || "").replace(/[^\d]/g, ""));
      const set = String(cells[2]?.textContent || "").trim().toUpperCase();
      const lang = String(cells[3]?.textContent || "").trim().toUpperCase();
      const stockText = String(cells[4]?.textContent || "").trim();
      const stock = /なし/.test(stockText) ? 0 : Number(stockText.replace(/[^\d]/g, ""));
      const iconHtml = cells[5]?.innerHTML || "";
      const foil = /foil/i.test(iconHtml);
      const condition = String(cells[6]?.textContent || "").trim().toUpperCase();
      const shop = String(row.querySelector(".shopname")?.textContent || "").trim();
      const priceLinks = [...row.querySelectorAll('a[href*="/price/"]')].map(link => link.href).filter(Boolean);
      if (priceLinks.length && !wisdomGuildCellsMatchCard(priceLinks, card)) return null;
      if (!Number.isFinite(price) || price <= 0) return null;
      if (targetSet && set !== targetSet) return null;
      if (targetLang && lang && lang !== targetLang) return null;
      if (targetFoil !== foil) return null;
      return { price, set, lang, stock: Number.isFinite(stock) ? stock : 0, condition, shop, foil };
    })
    .filter(Boolean);
  return chooseWisdomGuildPriceRow(rows, card);
}

function applyWisdomGuildPrice(card, result, url) {
  setPriceCacheEntry(card, "wisdom-guild", {
    source: "wisdom-guild",
    cacheVersion: WISDOM_GUILD_PRICE_CACHE_VERSION,
    cardId: card.id || "",
    scryfallId: card.scryfallId || "",
    name: nameOf(card),
    set: card.set || "",
    setName: card.setName || "",
    collectorNumber: card.collectorNumber || "",
    language: wisdomGuildLanguageForCard(card),
    condition: normalizeCardCondition(card.condition),
    finish: priceCacheFinish(card),
    valueJpy: result.price,
    stock: result.stock,
    shop: result.shop,
    selection: result.selection,
    conditionFallback: result.conditionFallback === true,
    matchedSet: result.set || "",
    matchedLanguage: result.lang || "",
    matchedCondition: result.condition || "",
    url,
    updatedAt: Date.now(),
  });
}

async function fetchWisdomGuildPriceForCard(card) {
  const errors = [];
  for (const cardName of wisdomGuildPriceNames(card)) {
    for (const stockOnly of [true, false]) {
      const url = wisdomGuildPriceUrl(card, cardName, { stockOnly });
      try {
        const html = await fetchWisdomGuildHtml(url);
        const result = parseWisdomGuildPriceRows(html, card);
        if (result && (stockOnly ? result.stock > 0 : true)) return { ...result, url, cardName };
      } catch (error) {
        errors.push(`${cardName}${stockOnly ? " 価格ページ在庫あり" : " 価格ページ全体"}: ${error?.message || "取得失敗"}`);
      }
    }
  }
  for (const cardName of wisdomGuildSearchNames(card)) {
    for (const stockOnly of [true, false]) {
      const url = wisdomGuildSearchUrl(card, cardName, { stockOnly });
      try {
        const html = await fetchWisdomGuildHtml(url);
        const result = parseWisdomGuildPriceRows(html, card);
        if (result && (stockOnly ? result.stock > 0 : true)) return { ...result, url, cardName };
      } catch (error) {
        errors.push(`${cardName}${stockOnly ? " 在庫あり" : " 全体"}: ${error?.message || "取得失敗"}`);
      }
    }
  }
  if (errors.length) throw new Error(errors.join(" / "));
  return null;
}

function chooseCardTraderProduct(products, card) {
  const primaryLanguage = cardTraderLanguageForCard(card);
  const languages = cardTraderPriceLanguagesForCard(card);
  const condition = cardTraderConditionForCard(card);
  const foil = cardTraderFoilForCard(card);
  const baseProducts = (products || [])
    .filter(product => !product.graded && !product.on_vacation)
    .filter(product => product.shipped_to_country !== false)
    .filter(product => !product.bundle_size || Number(product.bundle_size) === 1)
    .filter(product => product.properties_hash?.condition === condition)
    .filter(product => product.properties_hash?.mtg_foil === foil);
  for (const language of languages.filter(Boolean)) {
    const candidates = baseProducts
      .filter(product => product.properties_hash?.mtg_language === language)
      .map(product => {
        const price = cardTraderProductPrice(product);
        return { product, price, jpy: priceAmountToJpy(price), usd: priceAmountToUsd(price), usesEnglish: primaryLanguage === "jp" && language === "en" };
      })
      .filter(entry => entry.jpy != null)
      .sort((a, b) => a.jpy - b.jpy);
    if (candidates[0]) return candidates[0];
  }
  return null;
}

function applyCardTraderPrice(card, price, product) {
  const updatedAt = Date.now();
  const priceInfo = price?.price || cardTraderProductPrice(product);
  const currency = priceInfo.currency || "";
  const cents = priceInfo.cents ?? null;
  const jpy = Number(price?.jpy);
  const usd = Number.isFinite(Number(price?.usd)) ? Number(price.usd) : (state.fx?.usdJpy ? jpy / Number(state.fx.usdJpy) : null);
  setPriceCacheEntry(card, "cardtrader", {
    source: "cardtrader",
    cardId: card.id || "",
    scryfallId: card.scryfallId || "",
    name: nameOf(card),
    set: card.set || "",
    setName: card.setName || "",
    collectorNumber: card.collectorNumber || "",
    language: cardTraderLanguageForCard(card),
    condition: normalizeCardCondition(card.condition),
    finish: priceCacheFinish(card),
    valueUsd: usd,
    valueJpy: jpy,
    usesEnglish: product?.properties_hash?.mtg_language === "en" && cardTraderLanguageForCard(card) === "jp",
    currency,
    cents,
    formatted: priceInfo.formatted || "",
    productId: product?.id || "",
    updatedAt,
  });
  card.cardTraderPriceUpdatedAt = updatedAt;
  card.cardTraderPriceCurrency = currency;
  card.cardTraderPriceCents = cents;
  card.priceUpdatedAt = updatedAt;
}

const CARD_NAME_ALIASES = [
  {
    source: "manual",
    target: "Avatar Aang",
    aliases: ["アバター・アン", "アバター アン", "アバターアン"],
  },
];
const MTG_JP_CARD_INDEX = Array.isArray(window.MTG_JP_CARD_INDEX) ? window.MTG_JP_CARD_INDEX : [];
const MTGJSON_JP_SEARCH_INDEX = Array.isArray(window.MTGJSON_JP_SEARCH_INDEX) ? window.MTGJSON_JP_SEARCH_INDEX : [];
const JP_CARD_SEARCH_INDEX = [...MTG_JP_CARD_INDEX, ...MTGJSON_JP_SEARCH_INDEX];
const JP_INDEX_BY_SCRYFALL_ID = new Map();
const JP_INDEX_BY_ORACLE_ID = new Map();
const JP_INDEX_BY_EN_NAME = new Map();
const JP_STANDALONE_NAMES = new Map();
let JP_ALIAS_TARGETS_EXACT = new Map();
const JP_ALIAS_TARGET_CACHE = new Map();
let jpNormalizationCache = null, jpAliasNormalizationCache = null;
// The bundled DB is immutable during a page session. Build these only on use.
const JP_NORMALIZED_NAMES = new WeakMap();
let jpItemsBySet = null;

const SET_JA_NAMES = {
  nau: "ノークティス：深淵の水府", nac: "ノークティス：深淵の水府 統率者", big: "ビッグ・スコア",
  spm: "マーベル スパイダーマン",
  mar: "マーベル・マテリアル",
  spe: "マーベル スパイダーマン ウェルカム・デッキ",
  trk: "スター・トレック", trc: "スター・トレック コマンダー", sds: "宇宙暦",
  hob: "ホビット", hoc: "ホビット 統率者",
  msh: "マジック：ザ・ギャザリング | マーベル スーパー・ヒーローズ", msc: "マーベル スーパー・ヒーローズ 統率者",
  sos: "ストリクスヘイヴンの秘密", soa: "ストリクスヘイヴンの秘密 ミスティカルアーカイブ", soc: "ストリクスヘイヴンの秘密 統率者",
  tmt: "ミュータント タートルズ", tmc: "ミュータント タートルズ 統率者", pza: "ミュータント タートルズ ソース・マテリアル",
  ecl: "ローウィンの昏明", ecc: "ローウィンの昏明 統率者",
  eoe: "久遠の終端", eoc: "久遠の終端 統率者",
  inr: "イニストラード・リマスター",
  fin: "マジック：ザ・ギャザリング——FINAL FANTASY", fic: "FINAL FANTASY 統率者",
  tdm: "タルキール：龍嵐録", tdc: "タルキール：龍嵐録 統率者",
  dft: "霊気走破", drc: "霊気走破 統率者",
  fdn: "ファウンデーションズ", j25: "ジャンプスタート2025",
  dsk: "ダスクモーン：戦慄の館", dsc: "ダスクモーン：戦慄の館 統率者",
  blb: "ブルームバロウ", blc: "ブルームバロウ 統率者",
  mh3: "モダンホライゾン3", m3c: "モダンホライゾン3 統率者",
  otj: "サンダー・ジャンクションの無法者", otc: "サンダー・ジャンクションの無法者 統率者",
  mkm: "カルロフ邸殺人事件", mkc: "カルロフ邸殺人事件 統率者",
  lci: "イクサラン：失われし洞窟", lcc: "イクサラン：失われし洞窟 統率者",
  woe: "エルドレインの森", woc: "エルドレインの森 統率者",
  ltr: "指輪物語：中つ国の伝承", ltc: "指輪物語：中つ国の伝承 統率者",
  mat: "機械兵団の進軍：決戦の後に", mom: "機械兵団の進軍", moc: "機械兵団の進軍 統率者",
  one: "ファイレクシア：完全なる統一", onc: "ファイレクシア：完全なる統一 統率者",
  bro: "兄弟戦争", brc: "兄弟戦争 統率者",
  dmu: "団結のドミナリア", dmc: "団結のドミナリア 統率者",
  snc: "ニューカペナの街角", ncc: "ニューカペナの街角 統率者",
  neo: "神河：輝ける世界", nec: "神河：輝ける世界 統率者",
  vow: "イニストラード：真紅の契り", voc: "真紅の契り 統率者",
  mid: "イニストラード：真夜中の狩り", mic: "真夜中の狩り 統率者",
  afr: "フォーゴトン・レルム探訪", afc: "フォーゴトン・レルム探訪 統率者",
  stx: "ストリクスヘイヴン：魔法学院", c21: "統率者2021",
  khm: "カルドハイム", khc: "カルドハイム 統率者",
  znr: "ゼンディカーの夜明け", znc: "ゼンディカーの夜明け 統率者",
  iko: "イコリア：巨獣の棲処", c20: "統率者2020",
  thb: "テーロス還魂記", eld: "エルドレインの王権",
  m21: "基本セット2021", m20: "基本セット2020", m19: "基本セット2019",
  war: "灯争大戦", rna: "ラヴニカの献身", grn: "ラヴニカのギルド",
  dom: "ドミナリア", rix: "イクサランの相克", xln: "イクサラン",
  spg: "スペシャルゲスト", mb2: "ミステリーブースター2",
  "2x2": "ダブルマスターズ2022", "2xm": "ダブルマスターズ", cmm: "統率者マスターズ",
  dm2: "ドミナリア・リマスター", dmr: "ドミナリア・リマスター", tsr: "時のらせんリマスター",
  rvr: "ラヴニカ・リマスター", cma: "統率者アンソロジー", cm2: "統率者アンソロジー Volume II",
  clb: "統率者レジェンズ：バルダーズ・ゲートの戦い", cmr: "統率者レジェンズ",
  "40k": "ウォーハンマー40,000 統率者デッキ", who: "ドクター・フー 統率者デッキ",
  pip: "Fallout 統率者デッキ", sld: "Secret Lair Drop",
  j22: "ジャンプスタート2022", j21: "ジャンプスタート：ヒストリック・ホライゾン", jmp: "ジャンプスタート",
  m25: "マスターズ25th", ima: "アイコニックマスターズ", a25: "マスターズ25th",
  ema: "エターナルマスターズ", mm3: "モダンマスターズ2017", mm2: "モダンマスターズ2015", mma: "モダンマスターズ",
  vma: "ヴィンテージマスターズ", uma: "アルティメットマスターズ", mh2: "モダンホライゾン2", mh1: "モダンホライゾン",
  c19: "統率者2019", c18: "統率者2018", c17: "統率者2017", c16: "統率者2016", c15: "統率者2015", c14: "統率者2014", c13: "統率者2013",
  cns: "コンスピラシー", cn2: "コンスピラシー：王位争奪", c12: "統率者", cmd: "統率者",
  bbd: "バトルボンド", ust: "Unstable", unr: "Unhinged", ulg: "ウルザズ・レガシー",
  m18: "基本セット2018", hou: "破滅の刻", akh: "アモンケット", akr: "アモンケットリマスター", aer: "霊気紛争", kld: "カラデシュ", klr: "カラデシュリマスター",
  emn: "異界月", soi: "イニストラードを覆う影", ogw: "ゲートウォッチの誓い", bfz: "戦乱のゼンディカー",
  ori: "マジック・オリジン", dtk: "タルキール龍紀伝", frf: "運命再編", ktk: "タルキール覇王譚", v17: "From the Vault: Transform",
  m15: "基本セット2015", jou: "ニクスへの旅", bng: "神々の軍勢", ths: "テーロス",
  m14: "基本セット2014", dgm: "ドラゴンの迷路", gtc: "ギルド門侵犯", rtr: "ラヴニカへの回帰",
  m13: "基本セット2013", avr: "アヴァシンの帰還", dka: "闇の隆盛", isd: "イニストラード",
  m12: "基本セット2012", nph: "新たなるファイレクシア", mbs: "ミラディン包囲戦", som: "ミラディンの傷跡",
  m11: "基本セット2011", roe: "エルドラージ覚醒", wwk: "ワールドウェイク", zen: "ゼンディカー",
  m10: "基本セット2010", arb: "アラーラ再誕", con: "コンフラックス", ala: "アラーラの断片",
  "10e": "第10版", eve: "イーブンタイド", shm: "シャドウムーア", mor: "モーニングタイド", lrw: "ローウィン", lor: "ローウィン",
  fut: "未来予知", plc: "次元の混乱", tsp: "時のらせん",
  csp: "コールドスナップ", dis: "ディセンション", gpt: "ギルドパクト", rav: "ラヴニカ：ギルドの都",
  sok: "神河救済", bok: "神河謀叛", chk: "神河物語",
  "5dn": "フィフス・ドーン", dst: "ダークスティール", mrd: "ミラディン",
  scg: "スカージ", lgn: "レギオン", ons: "オンスロート",
  jud: "ジャッジメント", tor: "トーメント", ody: "オデッセイ",
  apc: "アポカリプス", pls: "プレーンシフト", inv: "インベイジョン",
  pcy: "プロフェシー", nem: "ネメシス", mmq: "メルカディアン・マスクス",
  uds: "ウルザズ・デスティニー", usg: "ウルザズ・サーガ",
  exo: "エクソダス", sth: "ストロングホールド", tmp: "テンペスト",
  wth: "ウェザーライト", vis: "ビジョンズ", mir: "ミラージュ",
  hml: "ホームランド", ice: "アイスエイジ", chr: "クロニクル",
  drk: "ザ・ダーク", leg: "レジェンド", atq: "アンティキティー", arn: "アラビアンナイト",
  "9ed": "第9版", "8ed": "第8版", "7ed": "第7版", "6ed": "第6版", "5ed": "第5版", "4ed": "第4版", "3ed": "リバイズド", "2ed": "アンリミテッド", lea: "リミテッド・エディション アルファ", leb: "リミテッド・エディション ベータ",
};

const COMPLETE_SET_OVERRIDES = {
  sos: { setSize: 271 },
};

const PRIMARY_SET_TYPES = new Set(["expansion", "core", "masters", "commander", "draft_innovation", "jumpstart"]);
const HIDDEN_SET_TYPES = new Set(["token", "memorabilia", "alchemy", "funny", "minigame", "promo", "box"]);
const HIDDEN_SET_NAME_PATTERN = /\b(promo|promos|arena|anthology|bonus sheet|alchemy|treasure chest|regional|showdown|love your lgs|through the ages|stellar sights|the big score)\b/i;
const SET_SEARCH_ALIASES = [
  { codes: ["spe"], terms: ["マーベル スパイダーマン ウェルカム・デッキ", "スパイダーマン ウェルカム・デッキ", "Spider-Man Welcome Deck", "SPE"] },
  { codes: ["mar"], terms: ["マーベル・マテリアル", "Marvel Material", "MAR"] },
  { codes: ["spm"], terms: ["マーベル スパイダーマン", "Magic: The Gathering | Marvel's Spider-Man", "SPM"] },
  { codes: ["spm", "mar", "spe"], terms: ["スパイダーマン", "Marvel's Spider-Man", "Spider-Man"] },
  { codes: ["hoc"], terms: ["ホビット統率者", "ホビット 統率者", "The Hobbit Commander", "Hobbit Commander", "HOC"] },
  { codes: ["hob", "hoc"], terms: ["ホビット", "The Hobbit", "Hobbit"] },
  { codes: ["trc"], terms: ["スター・トレック コマンダー", "スタートレック コマンダー", "スター・トレック統率者", "スター・トレック 統率者", "スタートレック統率者", "スタートレック 統率者", "Star Trek Commander", "TRC"] },
  { codes: ["sds"], terms: ["宇宙暦", "Stardates", "SDS"] },
  { codes: ["trk"], terms: ["TRK"] },
  { codes: ["trk", "trc", "sds"], terms: ["スター・トレック", "スタートレック", "Star Trek"] },
];

const FALLBACK_SETS = [
  { code: "spm", name: "Magic: The Gathering | Marvel's Spider-Man", released_at: "2025-09-26", set_type: "expansion" },
  { code: "mar", name: "Marvel's Spider-Man: Marvel Material", released_at: "2025-09-26", set_type: "masterpiece" },
  { code: "spe", name: "Marvel's Spider-Man Welcome Deck", released_at: "2025-09-26", set_type: "starter" },
  { code: "trk", name: "Star Trek", released_at: "2026-11-13", set_type: "expansion" },
  { code: "trc", name: "Star Trek Commander", released_at: "2026-11-13", set_type: "commander" },
  { code: "sds", name: "Stardates", released_at: "2026-11-13", set_type: "masterpiece" },
  { code: "hob", name: "Magic: The Gathering | The Hobbit", released_at: "2026-08-14", set_type: "expansion" },
  { code: "hoc", name: "Magic: The Gathering | The Hobbit Commander", released_at: "2026-08-14", set_type: "commander" },
  { code: "fin", name: "Magic: The Gathering—FINAL FANTASY", released_at: "2025-06-13", set_type: "expansion" },
  { code: "tdm", name: "Tarkir: Dragonstorm", released_at: "2025-04-11", set_type: "expansion" },
  { code: "dft", name: "Aetherdrift", released_at: "2025-02-14", set_type: "expansion" },
  { code: "fdn", name: "Magic: The Gathering Foundations", released_at: "2024-11-15", set_type: "core" },
  { code: "dsk", name: "Duskmourn: House of Horror", released_at: "2024-09-27", set_type: "expansion" },
  { code: "blb", name: "Bloomburrow", released_at: "2024-08-02", set_type: "expansion" },
  { code: "mh3", name: "Modern Horizons 3", released_at: "2024-06-14", set_type: "draft_innovation" },
  { code: "otj", name: "Outlaws of Thunder Junction", released_at: "2024-04-19", set_type: "expansion" },
  { code: "mkm", name: "Murders at Karlov Manor", released_at: "2024-02-09", set_type: "expansion" },
  { code: "lci", name: "The Lost Caverns of Ixalan", released_at: "2023-11-17", set_type: "expansion" },
  { code: "woe", name: "Wilds of Eldraine", released_at: "2023-09-08", set_type: "expansion" },
  { code: "ltr", name: "The Lord of the Rings: Tales of Middle-earth", released_at: "2023-06-23", set_type: "draft_innovation" },
  { code: "mom", name: "March of the Machine", released_at: "2023-04-21", set_type: "expansion" },
  { code: "one", name: "Phyrexia: All Will Be One", released_at: "2023-02-03", set_type: "expansion" },
  { code: "bro", name: "The Brothers' War", released_at: "2022-11-18", set_type: "expansion" },
  { code: "dmu", name: "Dominaria United", released_at: "2022-09-09", set_type: "expansion" },
  { code: "neo", name: "Kamigawa: Neon Dynasty", released_at: "2022-02-18", set_type: "expansion" },
];

function normalizeSetCode(value) {
  return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function getAllKnownSets() {
  const merged = new Map();
  [...FALLBACK_SETS, ...(Array.isArray(state.sets) ? state.sets : [])].forEach((set) => {
    const code = normalizeSetCode(set?.code);
    if (!code) return;
    const previous = merged.get(code) || {};
    merged.set(code, {
      ...previous,
      ...set,
      code,
      name: set?.name || previous.name || code.toUpperCase(),
      released_at: set?.released_at || previous.released_at || "",
      set_type: set?.set_type || previous.set_type || "",
    });
  });
  return [...merged.values()];
}

const SET_JA_NAME_CACHE = new Map();
let setJapaneseNamesIndexed = false;

function getSetJapaneseName(code) {
  const normalized = normalizeSetCode(code);
  if (!normalized) return "";
  const direct = SET_JA_NAMES[normalized] || "";
  if (direct) return direct;
  if (!setJapaneseNamesIndexed) {
    for (const entry of JP_CARD_SEARCH_INDEX) {
      if (!entry?.setNameJa) continue;
      const key = normalizeSetCode(entry.setCode);
      if (key && !SET_JA_NAME_CACHE.has(key)) SET_JA_NAME_CACHE.set(key, entry.setNameJa);
    }
    setJapaneseNamesIndexed = true;
  }
  return SET_JA_NAME_CACHE.get(normalized) || "";
}

function resolveSetInput(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const normalized = normalizeSetCode(raw);
  const sets = getAllKnownSets();
  const matched = sets.find(set => {
    const code = normalizeSetCode(set.code);
    const enName = normalizeSetCode(set.name);
    const jaName = normalizeSetCode(getSetJapaneseName(set.code));
    return code === normalized || enName === normalized || jaName === normalized;
  }) || sets.find(set => {
    const enName = normalizeSetCode(set.name);
    const jaName = normalizeSetCode(getSetJapaneseName(set.code));
    return normalized.length >= 3 && (enName.includes(normalized) || jaName.includes(normalized));
  });
  return normalizeSetCode(matched?.code || raw);
}

function compactSetDisplayName(value) {
  return String(value || "")
    .replace(/^\s*マジック\s*[：:]?\s*ザ\s*[・･]?\s*ギャザリング(?:®|™)?\s*(?:[|｜—–―ー\-:：]+\s*)*/i, "")
    .replace(/^\s*Magic\s*:\s*The\s+Gathering(?:®|™)?\s*(?:[|｜—–―ー\-:：]+\s*)*/i, "")
    .trim();
}

function setDisplayName(set) {
  const code = String(set.code || "").toLowerCase();
  const name = getSetJapaneseName(code) || set.name || code.toUpperCase();
  return `${compactSetDisplayName(name) || code.toUpperCase()}（${code.toUpperCase()}）`;
}

function isUsefulSet(set) {
  return Boolean(set?.code) && !HIDDEN_SET_TYPES.has(set.set_type);
}

function isPrimarySet(set) {
  if (!isUsefulSet(set)) return false;
  if (HIDDEN_SET_NAME_PATTERN.test(set.name || "")) return false;
  if (PRIMARY_SET_TYPES.has(set.set_type)) return true;
  return Boolean(getSetJapaneseName(set.code));
}

function renderSetSelects() {
  const allSets = getAllKnownSets()
    .filter(isUsefulSet)
    .sort((a, b) => String(b.released_at || "").localeCompare(String(a.released_at || "")));
  [els.searchSet, els.deckSearchSet].forEach(select => {
    if (!select) return;
    if (select.tagName !== "SELECT") return;
    const sets = allSets.filter(isPrimarySet);
    const options = ['<option value="">すべて</option>'].concat(
      sets.map(set => `<option value="${esc(normalizeSetCode(set.code))}">${esc(setDisplayName(set))}</option>`)
    ).join("");
    const current = select.value;
    select.innerHTML = options;
    if ([...select.options].some(option => option.value === current)) select.value = current;
  });
  renderSetPickers();
}

function normalizeSetPickerText(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[()\[\]{}（）【】「」『』・:：／/|｜\s_-]+/g, "");
}

function setPickerLabel(set) {
  const code = normalizeSetCode(set?.code);
  const ja = getSetJapaneseName(code);
  const en = set?.name || "";
  return compactSetDisplayName(ja || en) || code.toUpperCase();
}

function isRecentSetForPicker(set) {
  const releasedAt = Date.parse(set?.released_at || "");
  if (!Number.isFinite(releasedAt)) return false;
  return releasedAt >= Date.now() - 180 * DAY_MS;
}

function shouldShowSetInPicker(set) {
  return Boolean(getSetJapaneseName(set?.code)) || isRecentSetForPicker(set);
}

function getSetPickerSets() {
  const seen = new Set();
  return getAllKnownSets()
    .filter(isPrimarySet)
    .filter(shouldShowSetInPicker)
    .filter(set => {
      const code = normalizeSetCode(set?.code);
      if (!code || seen.has(code)) return false;
      seen.add(code);
      return true;
    })
    .sort((a, b) =>
      String(b.released_at || "").localeCompare(String(a.released_at || "")) ||
      String(a.name || "").localeCompare(String(b.name || ""))
    );
}

function setMatchesPickerQuery(set, query) {
  const normalizedQuery = normalizeSetPickerText(query);
  if (!normalizedQuery) return true;
  const code = normalizeSetCode(set?.code);
  const ja = getSetJapaneseName(code);
  const haystack = [
    code,
    set?.name || "",
    ja,
    setPickerLabel(set),
  ].map(normalizeSetPickerText).join(" ");
  return haystack.includes(normalizedQuery);
}

// 別イラスト・収録版 lists: narrow by expansion name (Japanese or English) or code. A code that is in the list wins, so
// "ONE" does not also bring every set with "one" in its English name. ヴ and バ行, and hiragana, count as the same.
function foldSetQueryText(value) {
  return normalizeSetPickerText(value)
    .replace(/[\u3041-\u3096]/g, letter => String.fromCharCode(letter.charCodeAt(0) + 0x60))
    .replace(/ヴァ/g, "バ").replace(/ヴィ/g, "ビ").replace(/ヴェ/g, "ベ").replace(/ヴォ/g, "ボ").replace(/ヴ/g, "ブ");
}

// Search words for sets without a Japanese name in the app (guild kits, Duel Decks, promos), read from the English name.
const SET_QUERY_WORDS = [
  [/Ravnica|\b(GRN|RNA)\b/, "ラヴニカ"], [/Innistrad/, "イニストラード"], [/Zendikar/, "ゼンディカー"], [/Mirrodin/, "ミラディン"], [/Phyrexia/, "ファイレクシア"],
  [/Eldrazi/, "エルドラージ"], [/Tempest/, "テンペスト"], [/Coldsnap/, "コールドスナップ"], [/Dragon's Maze/, "ドラゴンの迷路"], [/Baldur's Gate/, "バルダーズ・ゲート"],
  [/Fourth Edition/, "第4版"], [/Portal/, "ポータル"], [/Second Age/, "セカンドエイジ"], [/Three Kingdoms/, "三国志"], [/Planechase/, "プレインチェイス"], [/Archenemy/, "アーチエネミー"],
  [/Duel Decks/, "デュエルデッキ"], [/Premiere Shop/, "マジックプレミアショップ"], [/Game Night/, "ゲームナイト"], [/Secret Lair/, "シークレットレア"], [/Arena League/, "アリーナリーグ"],
  [/Judge/, "ジャッジ"], [/MagicFest/, "マジックフェスト"], [/Grand Prix/, "グランプリ"], [/Assassin's Creed/, "アサシンクリード"], [/Jurassic World/, "ジュラシックワールド"], [/Avatar/, "アバター"],
];

function setQueryWords(card, code) {
  const english = String(card?.set_name || "");
  return [code, getSetJapaneseName(code), english, ...SET_QUERY_WORDS.filter(([pattern]) => pattern.test(english)).map(([, word]) => word)];
}

function filterPrintsBySetQuery(cards, query) {
  const wanted = foldSetQueryText(query);
  if (!wanted) return cards;
  const codeOf = card => normalizeSetCode(card?.set);
  if (cards.some(card => codeOf(card) === wanted)) return cards.filter(card => codeOf(card) === wanted);
  const matches = new Map();
  return cards.filter(card => {
    const code = codeOf(card);
    if (!matches.has(code)) matches.set(code, setQueryWords(card, code).some(text => foldSetQueryText(text).includes(wanted)));
    return matches.get(code);
  });
}

function renderSetPickerList(list, input, query = "") {
  const selected = normalizeSetCode(input?.value);
  const sets = getSetPickerSets().filter(set => setMatchesPickerQuery(set, query));
  if (!sets.length) {
    list.innerHTML = '<p class="muted set-picker-empty">一致するセットがありません</p>';
    return;
  }
  list.innerHTML = sets.map(set => {
    const code = normalizeSetCode(set.code);
    const active = selected && selected === code;
    return `<button type="button" class="set-picker-option ${active ? "active" : ""}" data-set-code="${esc(code)}">
      <span>${esc(setPickerLabel(set))}</span>
      <small>${esc(set.released_at || "")}</small>
    </button>`;
  }).join("");
}

function renderSetPicker(input, pickerId) {
  if (!input) return;
  const label = input.closest("label");
  if (!label) return;
  label.classList.add("set-code-input-label");

  let picker = document.getElementById(pickerId);
  if (!picker) {
    picker = document.createElement("div");
    picker.id = pickerId;
    picker.className = "set-picker";
    label.insertAdjacentElement("afterend", picker);
  }

  const selectedCode = normalizeSetCode(input.value);
  const selectedSet = selectedCode
    ? getSetPickerSets().find(set => normalizeSetCode(set.code) === selectedCode)
    : null;
  const selectedLabel = selectedSet ? setPickerLabel(selectedSet) : (selectedCode ? selectedCode.toUpperCase() : "指定なし");

  picker.innerHTML = `
    <details class="set-picker-accordion">
      <summary>
        <span>エキスパンション</span>
        <strong>${esc(selectedLabel)}</strong>
      </summary>
      <div class="set-picker-body">
        <div class="set-picker-tools">
          <input type="search" class="set-picker-search" placeholder="セット名・略号で絞り込み">
          <button type="button" class="filter-reset set-picker-clear">指定なし</button>
        </div>
        <div class="set-picker-list"></div>
      </div>
    </details>`;

  const search = picker.querySelector(".set-picker-search");
  const list = picker.querySelector(".set-picker-list");
  const refreshList = () => renderSetPickerList(list, input, search?.value || "");
  refreshList();

  search?.addEventListener("input", refreshList);
  picker.querySelector(".set-picker-clear")?.addEventListener("click", () => {
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    updateAdvancedSearchSummary();
    renderSetSelects();
  });
  list.addEventListener("click", event => {
    const button = event.target.closest("[data-set-code]");
    if (!button) return;
    input.value = button.dataset.setCode || "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    updateAdvancedSearchSummary();
    renderSetSelects();
  });
}

function renderSetPickers() {
  renderSetPicker(els.searchSet, "searchSetPicker");
  renderSetPicker(els.deckSearchSet, "deckSearchSetPicker");
}

async function hydrateSetOptions() {
  renderSetSelects();
  if (!navigator.onLine) return;
  try {
    const response = await fetch("https://api.scryfall.com/sets", { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error();
    const data = await response.json();
    state.sets = (data.data || []).map(set => ({
      code: set.code,
      name: set.name,
      released_at: set.released_at,
      set_type: set.set_type,
      card_count: set.card_count,
    }));
    appStorage.setItem(KEYS.sets, JSON.stringify(state.sets));
    renderSetSelects();
    if (!$("#setCollection").hidden) renderSetCatalog();
  } catch {
    renderSetSelects();
  }
}

function buildScryfallFilters(color, mana, type, setCode = "") {
  const terms = [];
  if (color === "C") terms.push("id=c");
  else if (color === "M") terms.push("is:multicolor");
  else if (color) terms.push(`id>=${color.toLowerCase()}`);
  if (mana === "7+") terms.push("mv>=7");
  else if (mana !== "") terms.push(`mv=${mana}`);
  if (type) terms.push(`t:${type.toLowerCase()}`);
  const normalizedSet = resolveSetInput(setCode);
  if (normalizedSet) terms.push(`set:${normalizedSet}`);
  return terms.join(" ");
}

function quoteScryfall(value) {
  return String(value || "").trim().replaceAll('"', '\\"');
}

function selectedSearchColors(prefix = "search") {
  return [...document.querySelectorAll(prefix === "deckSearch" ? "[data-deck-search-color]:checked" : "[data-search-color]:checked")].map(input => input.value);
}

function buildSearchColorFilter(prefix = "search") {
  const colors = selectedSearchColors(prefix);
  if (!colors.length) return "";
  const order = ["W", "U", "B", "R", "G"];
  const nonColorless = order.filter(color => colors.includes(color));
  const hasColorless = colors.includes("C");
  const mode = $("#" + prefix + "ColorMode")?.value || "and";
  const colorText = nonColorless.join("").toLowerCase();
  const exactTerms = [];
  if (hasColorless) exactTerms.push("c=c");
  if (colorText) exactTerms.push(`c=${colorText}`);
  if (mode === "or") {
    return `(${colors.map(color => color === "C" ? "c=c" : `c:${color.toLowerCase()}`).join(" or ")})`;
  }
  if (mode === "exact") {
    return exactTerms.length > 1 ? `(${exactTerms.join(" or ")})` : exactTerms[0];
  }
  if (hasColorless && !colorText) return "c=c";
  if (hasColorless && colorText) return `c=c c>=${colorText}`;
  return `c>=${colorText}`;
}

const SCRYFALL_SUBTYPE_ALIASES = new Map([
  ["熊", "Bear"],
  ["狼", "Wolf"],
  ["人間", "Human"],
  ["エルフ", "Elf"],
  ["ゴブリン", "Goblin"],
  ["ゾンビ", "Zombie"],
  ["吸血鬼", "Vampire"],
  ["ウィザード", "Wizard"],
  ["戦士", "Warrior"],
  ["ドルイド", "Druid"],
  ["ドラゴン", "Dragon"],
  ["天使", "Angel"],
  ["デーモン", "Demon"],
  ["エレメンタル", "Elemental"],
  ["ビースト", "Beast"],
  ["猫", "Cat"],
  ["犬", "Dog"],
  ["鳥", "Bird"],
  ["魚", "Fish"],
]);

function normalizeScryfallSubtype(value) {
  const subtype = String(value || "").trim();
  return SCRYFALL_SUBTYPE_ALIASES.get(subtype) || subtype;
}

function localizedSubtypeNeedsClientFilter(value) {
  const subtype = String(value || "").trim();
  return Boolean(subtype && isJapanese(subtype) && normalizeScryfallSubtype(subtype) === subtype);
}

function getCardTypeLines(card) {
  const faces = Array.isArray(card?.card_faces) ? card.card_faces : [];
  return [
    card?.printed_type_line,
    card?.printedTypeLine,
    card?.type_line,
    card?.typeLine,
    ...faces.flatMap((face) => [
      face?.printed_type_line,
      face?.printedTypeLine,
      face?.type_line,
      face?.typeLine,
    ]),
  ].filter(Boolean);
}

function normalizeSubtypeToken(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLocaleLowerCase("ja")
    .replace(/[・･]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getSubtypeSegments(typeLine) {
  return String(typeLine || "")
    .split(/\s*\/\/\s*/)
    .flatMap((face) => {
      const parts = face.split(/\s*[—–]\s*|\s+-\s+/);
      return parts.length > 1 ? parts.slice(1) : [];
    })
    .map(normalizeSubtypeToken)
    .filter(Boolean);
}

function cardMatchesLocalizedSubtype(card, value) {
  const raw = normalizeSubtypeToken(value);
  const translated = normalizeSubtypeToken(normalizeScryfallSubtype(value));
  const needles = [...new Set([raw, translated].filter(Boolean))];
  if (!needles.length) return true;
  return getCardTypeLines(card).some((typeLine) => (
    getSubtypeSegments(typeLine).some((segment) => {
      const tokens = new Set(segment.split(" ").filter(Boolean));
      return needles.some((needle) => (
        needle.split(" ").filter(Boolean).every((token) => tokens.has(token))
      ));
    })
  ));
}

function stripLanguageFilter(filters) {
  return String(filters || "")
    .replace(/(?:^|\s)lang:[^\s)]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Scryfall matches Japanese card text only in a lang:ja search, so Japanese words in カードテキスト検索 search the
// Japanese prints whatever 言語 is set to; English words keep the chosen language.
function effectiveSearchLanguage(prefix = "search") {
  const oracleText = $("#" + prefix + "OracleText")?.value.trim() || "";
  if (isJapanese(oracleText)) return "ja";
  return $("#" + prefix + "Language")?.value || "";
}

function buildCardSearchFilters(options = {}) {
  const prefix = options.prefix || "search";
  const terms = [buildScryfallFilters("", $("#" + prefix + "Mana").value, $("#" + prefix + "Type").value, $("#" + prefix + "Set").value)];
  const language = effectiveSearchLanguage(prefix);
  const oracleText = $("#" + prefix + "OracleText")?.value.trim() || "";
  const format = $("#" + prefix + "Format")?.value || "";
  const subtype = options.omitSubtype ? "" : normalizeScryfallSubtype($("#" + prefix + "Subtype")?.value);
  const rarity = $("#" + prefix + "Rarity")?.value || "";
  const colorFilter = buildSearchColorFilter(prefix);
  if (language) terms.push(`lang:${language}`);
  if (oracleText) terms.push(`o:"${quoteScryfall(oracleText)}"`);
  if (format) terms.push(`legal:${format}`);
  if (subtype) terms.push(`t:"${quoteScryfall(subtype)}"`);
  if (rarity) terms.push(`rarity:${rarity}`);
  if (colorFilter) terms.push(colorFilter);
  return terms.filter(Boolean).join(" ");
}

function updateAdvancedSearchSummary() {
  updateDeckAdvancedSearchSummary();
  const summary = $("#advancedSearchSummary");
  if (!summary) return;
  const chips = [];
  if (els.searchMatch?.value === "exact") chips.push("完全一致");
  if (els.searchSet?.value) chips.push(`セット:${els.searchSet.value}`);
  const language = $("#searchLanguage")?.value || "";
  if (language) chips.push(`言語:${$("#searchLanguage").selectedOptions[0]?.textContent || language}`);
  if ($("#searchOracleText")?.value.trim()) chips.push("テキストあり");
  if ($("#searchFormat")?.value) chips.push(`フォーマット:${$("#searchFormat").selectedOptions[0]?.textContent}`);
  if (els.searchType?.value) chips.push(`タイプ:${els.searchType.options[els.searchType.selectedIndex]?.textContent || els.searchType.value}`);
  if ($("#searchSubtype")?.value.trim()) chips.push(`サブタイプ:${$("#searchSubtype").value.trim()}`);
  const colors = selectedSearchColors();
  if (colors.length) chips.push(`色:${colors.join("")}/${$("#searchColorMode")?.selectedOptions[0]?.textContent || "AND"}`);
  if (els.searchMana?.value) chips.push(`マナ:${els.searchMana.value}`);
  if ($("#searchRarity")?.value) chips.push(`レア:${$("#searchRarity").selectedOptions[0]?.textContent}`);
  summary.textContent = chips.length ? `詳細条件：${chips.join(" / ")}` : "詳細条件：指定なし";
}

function selectedOptionText(select) {
  if (!select || !select.value) return "";
  return select.options[select.selectedIndex]?.textContent?.trim() || select.value;
}

function filterChipValues(group) {
  return [...group.querySelectorAll('[aria-pressed="true"]')].map(button => button.dataset.value);
}

function filterChipLabels(group) {
  return [...group.querySelectorAll('[aria-pressed="true"]')].map(button => button.textContent.trim());
}

function setFilterChipValues(group, values) {
  group.querySelectorAll("[data-value]").forEach(button => button.setAttribute("aria-pressed", String(values.includes(button.dataset.value))));
}

function collectionColorSummary() {
  const colors = filterChipLabels(els.collectionColor).join("・");
  const range = filterChipValues($("#collectionColorRange"))[0];
  const rangeLabel = range === "any" ? "" : filterChipLabels($("#collectionColorRange"))[0];
  return colors && rangeLabel ? `${colors}（${rangeLabel}）` : colors || rangeLabel || "";
}

function resetCollectionChipFilters() {
  [els.collectionColor, els.collectionMana, els.collectionType].forEach(group => setFilterChipValues(group, []));
  setFilterChipValues($("#collectionColorRange"), ["any"]);
}

function updateCollectionFilterSummary() {
  if (!els.collectionFilterSummary) return;
  const chips = [];
  const color = collectionColorSummary();
  const mana = filterChipLabels(els.collectionMana).join("・");
  const type = filterChipLabels(els.collectionType).join("・");
  const price = selectedOptionText(els.collectionPriceFilter);
  const favoriteGroup = selectedOptionText(els.collectionFavoriteGroup);
  const setLabel = selectedOptionText($("#collectionSetFilter"));
  if (setLabel) chips.push(`セット:${setLabel}`);
  const formatLabel = selectedOptionText($("#collectionFormat"));
  if (formatLabel) chips.push(`フォーマット:${formatLabel}`);
  if ($("#collectionUnderFour").checked) chips.push("所持枚数4枚未満");
  if ($("#collectionFoilOnly").checked) chips.push("Foilのみ");
  if ($("#collectionReservedOnly").checked) chips.push("再録禁止のみ");
  if (color) chips.push(`色:${color}`);
  if (mana) chips.push(`マナ:${mana}`);
  if (type) chips.push(`タイプ:${type}`);
  if (price) chips.push(`価格:${price}`);
  if (els.collectionFavoritesOnly?.checked) chips.push("お気に入りのみ");
  if (favoriteGroup) chips.push(`お気に入り:${favoriteGroup}`);
  els.collectionFilterSummary.textContent = chips.length ? `詳細条件：${chips.join(" / ")}` : "詳細条件：指定なし";
}

function initAdvancedSearchUi() {
  const searchCard = document.querySelector(".search-card");
  const panel = searchCard?.querySelector(".search-filters");
  const row = els.cardSearch?.closest(".search-row");
  if (!searchCard || !panel || !row || $("#openAdvancedSearch")) return;

  const openButton = document.createElement("button");
  openButton.id = "openAdvancedSearch";
  openButton.type = "button";
  openButton.className = "ghost advanced-search-open";
  openButton.textContent = "詳細検索";
  row.append(openButton);

  const summary = document.createElement("p");
  summary.id = "advancedSearchSummary";
  summary.className = "advanced-search-summary";
  searchCard.insertBefore(summary, els.searchStatus);

  const dialog = document.createElement("dialog");
  dialog.id = "searchAdvancedDialog";
  dialog.innerHTML = `
    <form method="dialog" class="dialog-card advanced-search-dialog">
      <button class="dialog-close" value="cancel" aria-label="閉じる">×</button>
      <div>
        <span class="eyebrow">ADVANCED SEARCH</span>
        <h2>詳細検索</h2>
        <p class="muted">セット略号は <a href="https://scryfall.com/sets" target="_blank" rel="noopener">Scryfallのセット一覧</a> でも確認できます。</p>
      </div>
      <div id="advancedSearchPanelMount"></div>
      <div class="advanced-search-actions">
        <button id="applyAdvancedSearch" type="button">条件を適用</button>
        <button id="closeAdvancedSearch" class="filter-reset" type="button">閉じる</button>
      </div>
    </form>`;
  document.body.append(dialog);

  panel.classList.add("advanced-search-panel");
  $("#advancedSearchPanelMount").append(panel);
  els.searchSetIncludeExtras?.closest("label")?.remove();
  els.searchColor.closest("label").hidden = true;

  const extra = document.createElement("div");
  extra.className = "advanced-extra-fields";
  extra.innerHTML = `
    <label>言語<select id="searchLanguage">
      <option value="">指定なし</option><option value="ja">日本語</option><option value="en">英語</option><option value="zhs">中国語・簡体字</option><option value="zht">中国語・繁体字</option><option value="ko">韓国語</option><option value="fr">フランス語</option><option value="de">ドイツ語</option><option value="it">イタリア語</option><option value="es">スペイン語</option><option value="pt">ポルトガル語</option><option value="ru">ロシア語</option>
    </select></label>
    <label>カードテキスト検索<input id="searchOracleText" type="search" placeholder="例：打ち消す / 速攻 / draw a card"></label>
    <label>フォーマット<select id="searchFormat">
      <option value="">指定なし</option><option value="standard">スタンダード</option><option value="pioneer">パイオニア</option><option value="modern">モダン</option><option value="legacy">レガシー</option><option value="vintage">ヴィンテージ</option><option value="commander">統率者</option><option value="pauper">パウパー</option><option value="brawl">ブロール</option>
    </select></label>
    <label>サブタイプ検索<input id="searchSubtype" type="search" placeholder="例：Goblin / Samurai"></label>
    <label>レアリティ<select id="searchRarity">
      <option value="">指定なし</option><option value="common">コモン</option><option value="uncommon">アンコモン</option><option value="rare">レア</option><option value="mythic">神話レア</option><option value="special">特殊</option><option value="bonus">ボーナス</option>
    </select></label>
    <label>カラー条件<select id="searchColorMode"><option value="and">AND検索</option><option value="or">OR検索</option><option value="exact">完全一致</option></select></label>
    <fieldset class="advanced-color-box">
      <legend>カラー</legend>
      <label><input type="checkbox" data-search-color value="W">白</label>
      <label><input type="checkbox" data-search-color value="U">青</label>
      <label><input type="checkbox" data-search-color value="B">黒</label>
      <label><input type="checkbox" data-search-color value="R">赤</label>
      <label><input type="checkbox" data-search-color value="G">緑</label>
      <label><input type="checkbox" data-search-color value="C">無色</label>
    </fieldset>`;
  panel.insertBefore(extra, els.clearSearchFilters);
  $("#searchRarity")?.querySelector('option[value="special"]')?.remove();
  $("#searchRarity")?.querySelector('option[value="bonus"]')?.remove();

  openButton.addEventListener("click", () => { updateAdvancedSearchSummary(); dialog.showModal(); });
  $("#closeAdvancedSearch").addEventListener("click", () => { updateAdvancedSearchSummary(); dialog.close(); });
  $("#applyAdvancedSearch").addEventListener("click", () => { updateAdvancedSearchSummary(); dialog.close(); });
  panel.addEventListener("change", updateAdvancedSearchSummary);
  panel.addEventListener("input", updateAdvancedSearchSummary);
  updateAdvancedSearchSummary();
}

function updateDeckAdvancedSearchSummary() {
  const summary = $('#deckAdvancedSearchSummary');
  if (!summary) return;
  const panel = $('#deckAdvancedSearchPanel');
  const chips = [...panel.querySelectorAll('select,input:not([type="checkbox"])')]
    .filter(input => input.value && !['deckSearchColor','deckSearchColorMode'].includes(input.id) && !(input.id === 'deckSearchMatch' && input.value === 'partial') && input.id !== 'deckSearchSetPickerQuery')
    .map(input => input.tagName === 'SELECT' ? selectedOptionText(input) : input.value);
  const colors = selectedSearchColors('deckSearch');
  if (colors.length) chips.push(`色:${colors.join('')}/${selectedOptionText($('#deckSearchColorMode'))}`);
  summary.textContent = chips.length ? `詳細条件：${chips.join(' / ')}` : '詳細条件：指定なし';
}

function initDeckAdvancedSearchUi() {
  const panel = $('#deckSearchAddDialog .search-filters');
  const row = els.deckGlobalSearch.closest('.search-row');
  const button = document.createElement('button');
  button.type = 'button'; button.id = 'openDeckAdvancedSearch';
  button.className = 'ghost advanced-search-open'; button.textContent = '詳細検索';
  row.append(button);
  const summary = document.createElement('p');
  summary.id = 'deckAdvancedSearchSummary'; summary.className = 'advanced-search-summary';
  row.after(summary);
  const dialog = document.createElement('dialog'); dialog.id = 'deckAdvancedSearchDialog';
  dialog.innerHTML = `<form method="dialog" class="dialog-card advanced-search-dialog"><button class="dialog-close" aria-label="閉じる" value="cancel">×</button><h2>詳細検索</h2><div id="deckAdvancedSearchMount"></div><div class="advanced-search-actions"><button type="button" id="applyDeckAdvancedSearch">条件を適用</button><button type="button" id="closeDeckAdvancedSearch" class="filter-reset">閉じる</button></div></form>`;
  document.body.append(dialog);
  panel.id = 'deckAdvancedSearchPanel'; panel.classList.remove('compact-search-filters'); panel.classList.add('advanced-search-panel');
  $('#deckAdvancedSearchMount').append(panel);
  els.deckSearchColor.closest('label').hidden = true;
  const extra = document.createElement('div'); extra.className = 'advanced-extra-fields';
  extra.innerHTML = $('#searchAdvancedDialog .advanced-extra-fields').innerHTML.replaceAll('id="search','id="deckSearch').replaceAll('data-search-color','data-deck-search-color');
  panel.insertBefore(extra, els.clearDeckSearchFilters);
  panel.addEventListener('input', updateDeckAdvancedSearchSummary);
  panel.addEventListener('change', updateDeckAdvancedSearchSummary);
  dialog.addEventListener('close', updateDeckAdvancedSearchSummary);
  button.addEventListener('click',()=>{updateDeckAdvancedSearchSummary();dialog.showModal();});
  for (const id of ['applyDeckAdvancedSearch','closeDeckAdvancedSearch']) $('#'+id).addEventListener('click',()=>dialog.close());
  updateDeckAdvancedSearchSummary();
}


function hideToast() {
  if (!els.toast) return;
  els.toast.classList.remove("show", "sticky");
}

function showToast(message, options = {}) {
  if (!els.toast) return;
  const sticky = options.sticky === true;
  els.toast.replaceChildren();
  const body = document.createElement("span");
  body.textContent = message;
  els.toast.appendChild(body);
  const close = document.createElement("button");
  close.type = "button";
  close.className = "toast-close";
  close.setAttribute("aria-label", "通知を閉じる");
  close.textContent = "×";
  close.addEventListener("click", hideToast);
  els.toast.appendChild(close);
  els.toast.classList.toggle("sticky", sticky);
  els.toast.classList.add("show");
  clearTimeout(showToast.timer);
  if (!sticky) showToast.timer = setTimeout(hideToast, 2200);
}

function hideInlineStatus(element) {
  if (!element) return;
  clearTimeout(element.statusTimer);
  element.classList.remove("show");
  element.textContent = "";
}

function showInlineStatus(element, message, options = {}) {
  if (!element) return;
  const sticky = options.sticky === true;
  element.textContent = "";
  if (sticky) {
    const text = document.createElement("span");
    text.textContent = message;
    const close = document.createElement("button");
    close.type = "button";
    close.className = "inline-status-close";
    close.setAttribute("aria-label", "メッセージを閉じる");
    close.textContent = "×";
    close.addEventListener("click", () => hideInlineStatus(element));
    element.append(text, close);
  } else {
    element.textContent = message;
  }
  element.classList.add("show");
  clearTimeout(element.statusTimer);
  if (!sticky) element.statusTimer = setTimeout(() => hideInlineStatus(element), 2200);
}

// Android back button: tabs other than search and open screens on top of a tab (set contents, scanner)
// are history entries, so back returns to the previous screen and only leaves the app from the search tab.
const HOME_VIEW = "search";
function historyDepth() { return Number(history.state?.mtgDepth) || 0; }
function activeViewName() { return document.querySelector(".view.active")?.id.replace(/View$/, "") || HOME_VIEW; }
// 「不具合を報告」 opens a Google Form with facts about the app and device filled in; never card or deck data.
const BUG_REPORT_FORM = "https://docs.google.com/forms/d/e/1FAIpQLScvdFGaquY3pdnUHOE1kry1ol5NZ4NI-v9RgvXCq4UvtMz6xQ/viewform";
const BUG_REPORT_INFO_FIELD = "entry.1034315406"; // the form's アプリ情報 question
const BUG_REPORT_VIEW_LABELS = { search: "検索", collection: "コレクション", decks: "デッキ", purchases: "購入予定" };
let viewBeforeSettings = "";
function bugReportUrl(device = {}) {
  const info = [
    `バージョン：${APP_VERSION}`,
    `直前の画面：${BUG_REPORT_VIEW_LABELS[viewBeforeSettings] || "不明"}`,
    `開き方：${isStandaloneApp() ? "インストールしたアプリ" : "ブラウザー"}`,
    device.model ? `機種：${device.model}` : "",
    device.platform ? `OS：${[device.platform, device.platformVersion].filter(Boolean).join(" ")}` : "",
    `画面の大きさ：${window.innerWidth}×${window.innerHeight}`,
    `ブラウザー：${navigator.userAgent}`,
  ].filter(Boolean).join("\n");
  return `${BUG_REPORT_FORM}?${new URLSearchParams({ usp: "pp_url", [BUG_REPORT_INFO_FIELD]: info })}`;
}
function isStandaloneApp() { return Boolean(window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone); }
async function updateBugReportLink() {
  const link = $("#bugReportLink");
  if (!link) return;
  link.href = bugReportUrl();
  // Android Chrome hides the model in the user agent and gives it only here; other browsers lack this.
  try {
    const device = await navigator.userAgentData?.getHighEntropyValues(["model", "platformVersion"]);
    if (device) link.href = bugReportUrl(device);
  } catch {}
}

function showView(name, { fromHistory = false } = {}) {
  if (!fromHistory) {
    const depth = historyDepth();
    if (name === HOME_VIEW && depth) { history.go(-depth); return; } // popstate then shows the search tab
    if (name !== HOME_VIEW) {
      const entry = { mtgDepth: depth || 1, view: name };
      if (depth) history.replaceState(entry, ""); else history.pushState(entry, "");
    }
  }
  if (name === "settings" && activeViewName() !== "settings") viewBeforeSettings = activeViewName();
  if (name !== "purchases") cancelPurchaseReorder();
  document.querySelectorAll(".view").forEach(view => view.classList.toggle("active", view.id === `${name}View`));
  document.querySelectorAll(".bottom-nav button").forEach(button => button.classList.toggle("active", button.dataset.view === name));
  if (name === "decks") renderDecks();
  if (name === "purchases") { renderPurchases(); refreshPurchasePrices(); }
  if (name === "settings") { renderBackupSummary(); updateWisdomGuildSettingsUi(); updateCardTraderSettingsUi(); void updateBugReportLink(); }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderBackupSummary() {
  if (!els.backupSummary) return;
  const totalCards = state.collection.reduce((sum, card) => sum + Number(card.quantity || 0), 0);
  const uniqueCards = state.collection.length;
  const decks = state.decks.length;
  const lastExportedAt = state.backupMeta?.lastExportedAt || 0;
  els.backupSummary.innerHTML = `
    <span><b>${totalCards.toLocaleString("ja-JP")}</b><small>所持枚数</small></span>
    <span><b>${uniqueCards.toLocaleString("ja-JP")}</b><small>種類</small></span>
    <span><b>${decks.toLocaleString("ja-JP")}</b><small>デッキ</small></span>
    <span><b>${esc(formatDateTime(lastExportedAt))}</b><small>最終バックアップ</small></span>`;
  if (document.querySelector("#settingsView.active")) void renderStorageProtection();
}

// Whether the browser keeps this site's data when the device runs low on space, and how much the site uses.
async function renderStorageProtection() {
  const element = $("#storageProtectionStatus");
  if (!element || !navigator.storage?.estimate) return;
  const size = bytes => bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)}GB` : `${Math.max(1, Math.round(bytes / 1e6)).toLocaleString("ja-JP")}MB`;
  try {
    const [persisted, estimate] = await Promise.all([navigator.storage.persisted ? navigator.storage.persisted() : false, navigator.storage.estimate()]);
    const protection = persisted
      ? "データ保護：許可されています（空き容量が少なくなっても、ブラウザが自動で消すことはありません）"
      : "データ保護：許可されていません。空き容量が少なくなると、ブラウザがデータを消すことがあります。こまめにバックアップを保存してください";
    element.textContent = `${protection}。使用容量 約${size(estimate.usage || 0)}${estimate.quota ? ` / 上限 約${size(estimate.quota)}` : ""}`;
    element.classList.toggle("warning", !persisted);
  } catch { element.textContent = ""; }
}

async function searchCards() {
  const requestId = ++searchRequestId;
  searchRenderLimit = 50;
  $("#moreSearchResults").hidden = true;
  const query = els.cardSearch.value.trim();
  const rawSubtype = $("#searchSubtype")?.value.trim() || "";
  const clientSubtype = rawSubtype;
  const localizedSubtype = localizedSubtypeNeedsClientFilter(rawSubtype) ? rawSubtype : "";
  const filters = buildCardSearchFilters({ omitSubtype: Boolean(localizedSubtype) });
  const exactMatch = Boolean(query) && els.searchMatch.value === "exact";
  const exhaustiveAdvancedSearch = Boolean(stripLanguageFilter(filters) || clientSubtype);
  const maxCandidates = exactMatch ? 30 : Number.POSITIVE_INFINITY;
  if (!query && !stripLanguageFilter(filters) && !clientSubtype) { els.searchButton.disabled = false; els.searchStatus.textContent = "カード名または検索条件を指定してください"; return; }
  els.searchButton.disabled = true;
  els.searchStatus.textContent = navigator.onLine ? "検索中…" : "オフラインのため検索できません";
    state.searchResults = [];
    state.searchGroups = [];
    els.searchResults.innerHTML = "";
    updateClearSearchResultsButton();
    if (!navigator.onLine) { els.searchButton.disabled = false; updateClearSearchResultsButton(); return; }

  const selectedLanguage = effectiveSearchLanguage("search");
  const oracleText = $("#searchOracleText")?.value.trim() || "";
  const sourceLang = selectedLanguage || ([query, rawSubtype, oracleText].some(isJapanese) ? "ja" : "en");
  const targetLang = sourceLang === "ja" ? "en" : "ja";
  const applySubtypeFilter = cards => clientSubtype
    ? (cards || []).filter(card => cardMatchesLocalizedSubtype(card, clientSubtype))
    : (cards || []);
  let primaryCards = [];
  let lastError = null;
  try {
    if (isSetScopedCardSearch(query)) {
      els.searchStatus.textContent = "セットの全カードを取得中…";
      const completeSet = await fetchCompleteSetCandidates(els.searchSet.value, filters);
      if (requestId !== searchRequestId) return;
      const matchingSetCards = applySubtypeFilter(completeSet.cards);
      if (!matchingSetCards.length) throw new Error(completeSet.error?.details || "カードが見つかりませんでした");
      const preferJpDisplay = selectedLanguage === "ja";
      state.searchResults = applyJpIndexToCards(matchingSetCards.map(card => (
        preferJpDisplay ? { ...card, _preferJpDisplay: true } : card
      ))).map(card => ({ ...card, _setScopedResult: true }));
      renderSearchResults();
      const uniqueCount = state.searchGroups.length;
      const indexedText = completeSet.indexedCount > uniqueCount ? `（DB登録 ${completeSet.indexedCount}件）` : "";
      els.searchStatus.textContent = `${uniqueCount}種類を表示${indexedText}`;
      return;
    }
    // A set name lists the whole set, the same way as choosing it in the expansion picker.
    const setAliasCodes = exactMatch || /\bset:/i.test(filters) ? [] : setAliasCodesForQuery(query);
    if (setAliasCodes.length) {
      els.searchStatus.textContent = "セットの全カードを取得中…";
      const setResults = [];
      for (const code of setAliasCodes) setResults.push(await fetchCompleteSetCandidates(code, setAliasSearchFilters(code, filters)));
      if (requestId !== searchRequestId) return;
      const setCards = applySubtypeFilter(mergeSetAliasCards(setResults));
      if (setCards.length) {
        state.searchResults = applyJpIndexToCards(setCards.map(card => (
          sourceLang === "ja" ? { ...card, _preferJpDisplay: true } : card
        ))).map(card => ({ ...card, _setScopedResult: true }));
        renderSearchResults();
        els.searchStatus.textContent = `${state.searchGroups.length}種類を表示`;
        return;
      }
    }
    const searchResult = await fetchSearchCandidates(query, filters, sourceLang, exactMatch, maxCandidates, {
      exhaustive: exhaustiveAdvancedSearch,
      localizedSubtype: clientSubtype,
      onProgress: cards => {
        if (requestId !== searchRequestId) return;
        state.searchResults = applySubtypeFilter(applyJpIndexToCards(cards));
        renderSearchResults();
        els.searchStatus.textContent = `${state.searchGroups.length}種類を表示・続きを検索中…`;
      },
      onLoading: loaded => {
        if (requestId !== searchRequestId) return;
        els.searchStatus.textContent = `${state.searchGroups.length}種類を表示・続きを検索中…（${loaded}件読み込み済み）`;
      },
    });
    if (requestId !== searchRequestId) return;
    primaryCards = searchResult.cards;
    lastError = searchResult.error;
    if (!primaryCards.length) throw new Error(lastError?.details || "カードが見つかりませんでした");

    state.searchResults = applySubtypeFilter(applyJpIndexToCards(primaryCards));
    renderSearchResults();
    const exactOracleIds = findExactOracleIds(primaryCards, query);
    if (exactMatch && exactOracleIds.length) {
      els.searchStatus.textContent = "同じカードの日英版を取得中…";
      const unifiedPrints = await fetchUnifiedPrints(exactOracleIds.slice(0, 3), filters);
      if (requestId !== searchRequestId) return;
      const unifiedCards = sortUnifiedPrints(unifiedPrints).map(card => sourceLang === "ja" ? { ...card, _preferJpDisplay: true } : card);
      state.searchResults = applySubtypeFilter(applyJpIndexToCards(unifiedCards));
    } else {
      els.searchStatus.textContent = `${state.searchGroups.length}種類を表示・反対言語のカードも検索中…`;
      const counterpartCards = await fetchCounterparts(primaryCards, targetLang, filters);
      if (requestId !== searchRequestId) return;
      const mergedCards = searchResult.source === "local" || exhaustiveAdvancedSearch
        ? [...primaryCards, ...counterpartCards]
        : mergeLanguageResults(primaryCards, counterpartCards);
      const indexedCards = applySubtypeFilter(applyJpIndexToCards(mergedCards));
      state.searchResults = indexedCards;
    }
    renderSearchResults();
    const displayedCards = state.searchGroups.map(group => group.card).filter(Boolean);
    // Count by the name actually shown, not by the print's language: an English print can show its Japanese name.
    const jaCount = displayedCards.filter(card => isJapanese(nameOf(card))).length;
    const enCount = displayedCards.length - jaCount;
    els.searchStatus.textContent = `${displayedCards.length}種類を表示（日本語 ${jaCount}件・英語 ${enCount}件）`;
  } catch (err) {
    if (requestId !== searchRequestId) return;
    els.searchStatus.textContent = readableErrorMessage(err, "検索に失敗しました。通信状態を確認してください");
  } finally {
    if (requestId === searchRequestId) {
      els.searchButton.disabled = false;
      updateClearSearchResultsButton();
    }
  }
}

// Short-lived search-only cache. Store serialized responses so callers cannot
// mutate cached cards; bound memory and never persist these pages to storage.
const searchPageCache = new Map();
const searchPagePending = new Map();
function cachedSearchPage(url) {
  const entry = searchPageCache.get(url);
  if (entry && Date.now() - entry.time < 300000) return entry;
  searchPageCache.delete(url);
  return null;
}
async function fetchSearchPage(url) {
  const cached = cachedSearchPage(url);
  if (cached) return JSON.parse(cached.json);
  if (!searchPagePending.has(url)) {
    const pending = (async () => {
      const response = await fetch(url);
      const data = await response.json();
      const json = JSON.stringify({ ok: response.ok, data });
      if ((response.ok || response.status === 404) && json.length * 2 <= 8000000) {
        searchPageCache.set(url, { time: Date.now(), json });
        let size = [...searchPageCache.values()].reduce((sum, entry) => sum + entry.json.length * 2, 0);
        while (searchPageCache.size > 24 || size > 8000000) {
          const key = searchPageCache.keys().next().value;
          size -= searchPageCache.get(key).json.length * 2;
          searchPageCache.delete(key);
        }
      }
      return json;
    })();
    searchPagePending.set(url, pending);
  }
  const pending = searchPagePending.get(url);
  try { return JSON.parse(await pending); }
  finally { if (searchPagePending.get(url) === pending) searchPagePending.delete(url); }
}

// The app's own errors are already in Japanese; a browser error ("Failed to fetch", a JSON parse error) is not shown as is.
function readableErrorMessage(error, fallback = "通信に失敗しました。通信状態を確認して、もう一度お試しください。") {
  const message = String(error?.message || "");
  return /[\u3040-\u30ff\u4e00-\u9fff]/.test(message) ? message : fallback;
}

async function fetchScryfallSearch(q, options = {}) {
  const params = new URLSearchParams({ q, unique: options.unique || "prints", order: options.order || "name", include_multilingual: "true" });
  if (options.dir) params.set("dir", options.dir);
  try {
    const response = await fetchSearchPage(`https://api.scryfall.com/cards/search?${params}`);
    return response.ok ? { ok: true, data: response.data } : { ok: false, error: response.data };
  } catch {
    return { ok: false, error: { details: "Scryfallへの通信に失敗しました。時間をおいて再検索してください。" } };
  }
}

async function fetchScryfallCardsByIds(ids) {
  const uniqueIds = [...new Set((ids || []).filter(Boolean))].slice(0, 75);
  if (!uniqueIds.length) return { ok: true, data: { data: [] } };
  try {
    const response = await fetch("https://api.scryfall.com/cards/collection", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ identifiers: uniqueIds.map(id => ({ id })) }),
    });
    if (response.ok) return { ok: true, data: await response.json() };
    return { ok: false, error: await response.json().catch(() => null) };
  } catch {
    return { ok: false, error: { details: "Scryfallへの通信に失敗しました。時間をおいて再検索してください。" } };
  }
}

async function fetchAllScryfallSearch(q, options = {}) {
  const first = await fetchScryfallSearch(q, options);
  if (!first.ok) return first;
  const cards = [...first.data.data];
  let nextPage = first.data.has_more ? first.data.next_page : null;
  if (nextPage) options.onPage?.(cards);
  while (nextPage) {
    if (!cachedSearchPage(nextPage)) await new Promise(resolve => setTimeout(resolve, 80));
    let response;
    try { response = await fetchSearchPage(nextPage); }
    catch { return { ok: false, error: { details: "Scryfallへの通信に失敗しました。時間をおいて再検索してください。" } }; }
    if (!response.ok) return { ok: false, error: response.data };
    const page = response.data;
    cards.push(...page.data);
    if (page.has_more) options.onPage?.(cards);
    nextPage = page.has_more ? page.next_page : null;
  }
  return { ok: true, data: { ...first.data, data: cards, has_more: false, next_page: null } };
}

function normalizeCardName(value) {
  const cache = typeof jpNormalizationCache === "undefined" ? null : jpNormalizationCache;
  const key = String(value || "");
  if (cache?.has(key)) return cache.get(key);
  const normalized = stripJapaneseReadings(key).normalize("NFKC").trim().toLocaleLowerCase("ja").replaceAll(/\s+/g, " ");
  cache?.set(key, normalized);
  return normalized;
}

function stripJapaneseReadings(value) {
  return String(value || "").replace(/[\uff08(][\u3041-\u3096\u30a1-\u30fa\u30fc\u30fb\uff65\s]+[\uff09)]/g, "");
}

function normalizeAliasKey(value) {
  const cache = typeof jpAliasNormalizationCache === "undefined" ? null : jpAliasNormalizationCache;
  const key = String(value || "");
  if (cache?.has(key)) return cache.get(key);
  const normalized = normalizeCardName(key).replaceAll(/[・･\s'’"“”\-‐‑‒–—―]/g, "");
  cache?.set(key, normalized);
  return normalized;
}

async function fetchScryfallCardsByIdChunks(ids) {
  const uniqueIds = [...new Set((ids || []).filter(Boolean))];
  const cards = [];
  let lastError = null;
  for (let index = 0; index < uniqueIds.length; index += 75) {
    const result = await fetchScryfallCardsByIds(uniqueIds.slice(index, index + 75));
    if (result.ok) cards.push(...(result.data.data || []));
    else lastError = result.error;
    if (index + 75 < uniqueIds.length) await new Promise(resolve => setTimeout(resolve, 80));
  }
  return { cards, error: lastError };
}

function setAliasCodesForQuery(query) {
  const key = normalizeAliasKey(query);
  if (!key) return [];
  const match = SET_SEARCH_ALIASES.find(alias => alias.terms.some(term => normalizeAliasKey(term) === key));
  return match ? match.codes : [];
}

function setAliasSearchFilters(code, filters) {
  return [`set:${normalizeSetCode(code)}`, filters].filter(Boolean).join(" ");
}

// A complete set can hold several prints of one card (indexed print, search result, official Japanese variant).
// The first stays in place unless a later one is Japanese and it isn't.
function mergeSetAliasCards(results) {
  const merged = new Map();
  for (const card of results.flatMap(result => result.cards || [])) {
    if (!card?.id) continue;
    const key = `${String(card.set || "").toLowerCase()}:${card.oracle_id || card.id}`;
    const current = merged.get(key);
    const isJapanesePrint = entry => entry.lang === "ja" || Boolean(entry._supplementalJpVariant);
    if (!current || (isJapanesePrint(card) && !isJapanesePrint(current))) merged.set(key, card);
  }
  return [...merged.values()];
}

function buildSetAliasSearchQuery(codes, filters) {
  const setTerms = [...new Set(codes.map(normalizeSetCode).filter(Boolean))].map(code => `set:${code}`);
  if (!setTerms.length) return "";
  return [`(${setTerms.join(" or ")})`, filters].filter(Boolean).join(" ");
}

function cardSearchNames(card) {
  return [
    card.name,
    card.printed_name,
    card.jpName,
    ...(card.card_faces || []).flatMap(face => [face.name, face.printed_name]),
  ].filter(Boolean);
}

function pushUniqueTarget(map, key, targets) {
  if (!key || !targets.length) return;
  const existing = map.get(key) || [];
  targets.forEach(target => {
    if (target && !existing.includes(target)) existing.push(target);
  });
  map.set(key, existing);
}

function jpIndexCardTitles(item) {
  const names = [item.scryfallName, ...(item.enNames || [])].filter(Boolean);
  const fullNames = names.filter(name => name.includes("//"));
  return fullNames.length ? [...new Set(fullNames.flatMap(name => [name, name.split("//")[0].trim()]))] : names;
}

function betterJapaneseIndexItem(candidate, current) {
  const score = item => Math.max(-Infinity, ...(item?.jaNames || []).map(scoreJapaneseDisplayName));
  return !current || score(candidate) > score(current);
}

function preferredIndexedJapaneseName(card) {
  const items = [JP_INDEX_BY_ORACLE_ID.get(card.oracle_id || card.oracleId),
    JP_INDEX_BY_EN_NAME.get(normalizeCardName(card.name || ""))].filter(Boolean);
  return sortJapaneseDisplayNames(items.flatMap(displayJaNamesForIndexItem))[0] || "";
}

// First pass for one index item: its Scryfall ID, oracle ID, English names and standalone Japanese name.
function indexJpItem(item) {
  const targets = jpIndexCardTitles(item);
  // Multi-face aliases also contain spell names: never map those to the full card title.
  const singleNames = [...new Set(targets)];
  if (singleNames.length === 1 && !singleNames[0].includes("//")) {
    const key = normalizeCardName(singleNames[0]);
    if (!JP_STANDALONE_NAMES.has(key)) {
      const japaneseName = sortJapaneseDisplayNames((item.jaNames || [])
        .map(stripJapaneseReadings).filter(name => isJapanese(name) && !name.includes("//")))[0];
      if (japaneseName) JP_STANDALONE_NAMES.set(key, japaneseName);
    }
  }
  if (item.scryfallId && !JP_INDEX_BY_SCRYFALL_ID.has(item.scryfallId)) JP_INDEX_BY_SCRYFALL_ID.set(item.scryfallId, item);
  if (item.oracleId && betterJapaneseIndexItem(item, JP_INDEX_BY_ORACLE_ID.get(item.oracleId))) JP_INDEX_BY_ORACLE_ID.set(item.oracleId, item);
  targets.forEach(name => {
    const key = normalizeCardName(name);
    if (key && betterJapaneseIndexItem(item, JP_INDEX_BY_EN_NAME.get(key))) JP_INDEX_BY_EN_NAME.set(key, item);
  });
}
// Second pass: every name (and localized spell name) of an item points to its card titles.
function addJpAliasTargets(items, map) {
  items.forEach(item => {
    const targets = jpIndexCardTitles(item);
    jpIndexNames(item).forEach(name => pushUniqueTarget(map, normalizeAliasKey(name), targets));
  });
}
function buildJpSearchIndexes(items = JP_CARD_SEARCH_INDEX) {
  jpNormalizationCache = new Map(); jpAliasNormalizationCache = new Map();
  try {
    items.forEach(indexJpItem);
    // Localized spell names depend on the complete standalone-name map above.
    addJpAliasTargets(items, JP_ALIAS_TARGETS_EXACT);
  } finally { jpNormalizationCache = null; jpAliasNormalizationCache = null; }
}

// Building every map from the large MTGJSON list took seconds on a phone before the app could show anything.
// Startup builds the small hand-made index only; the MTGJSON part follows in short slices after the first screen.
// The end result is the same as building everything at once: items are added in the same order, and the alias map
// is rebuilt over the whole list, then swapped in. Searches wait for it (jpIndexReady).
async function completeJpSearchIndexes(extraItems) {
  const SLICE = 1000;
  const pause = () => new Promise(resolve => setTimeout(resolve, 0));
  await pause();
  for (let index = 0; index < extraItems.length; index += SLICE) {
    jpNormalizationCache = new Map();
    try { extraItems.slice(index, index + SLICE).forEach(indexJpItem); } finally { jpNormalizationCache = null; }
    await pause();
  }
  const aliases = new Map();
  for (let index = 0; index < JP_CARD_SEARCH_INDEX.length; index += SLICE) {
    jpNormalizationCache = new Map(); jpAliasNormalizationCache = new Map();
    try { addJpAliasTargets(JP_CARD_SEARCH_INDEX.slice(index, index + SLICE), aliases); } finally { jpNormalizationCache = null; jpAliasNormalizationCache = null; }
    await pause();
  }
  JP_ALIAS_TARGETS_EXACT = aliases;
  JP_ALIAS_TARGET_CACHE.clear();
}
buildJpSearchIndexes(MTG_JP_CARD_INDEX);
const jpIndexReady = MTGJSON_JP_SEARCH_INDEX.length
  ? completeJpSearchIndexes(MTGJSON_JP_SEARCH_INDEX).catch(error => console.error(error))
  : Promise.resolve();

function jpIndexMatchesCard(item, card) {
  const cardScryfallId = card.id || card.scryfallId || "";
  if (item.scryfallId && cardScryfallId && item.scryfallId === cardScryfallId) return true;
  const cardOracleId = card.oracle_id || card.oracleId || "";
  if (item.oracleId && cardOracleId && item.oracleId === cardOracleId) return true;
  const setMatch = !item.setCode || String(card.set || card.setCode || "").toLowerCase() === String(item.setCode).toLowerCase();
  const numberMatch = item.collectorNumber && String(card.collector_number || card.collectorNumber || "") === String(item.collectorNumber);
  if (setMatch && numberMatch) return true;
  if (item.collectorNumber && String(card.collector_number || card.collectorNumber || "")) return false;
  const names = [card.name, card.card_faces?.[0]?.name].filter(Boolean).map(normalizeCardName);
  const indexNames = jpIndexCardTitles(item).map(normalizeCardName);
  return indexNames.some(name => names.includes(name));
}

function jpIndexForCard(card) {
  const scryfallId = card.id || card.scryfallId || "";
  if (scryfallId && JP_INDEX_BY_SCRYFALL_ID.has(scryfallId)) return JP_INDEX_BY_SCRYFALL_ID.get(scryfallId);
  const exactPrint = MTG_JP_CARD_INDEX.find(item => jpIndexImageMatchesCard(item, card));
  if (exactPrint) return exactPrint;
  const oracleId = card.oracle_id || card.oracleId || "";
  if (oracleId && JP_INDEX_BY_ORACLE_ID.has(oracleId)) return JP_INDEX_BY_ORACLE_ID.get(oracleId);
  const names = [card.name, card.card_faces?.[0]?.name].filter(Boolean).map(normalizeCardName);
  for (const name of names) {
    const item = JP_INDEX_BY_EN_NAME.get(name);
    if (item) return item;
  }
  return MTG_JP_CARD_INDEX.find(item => jpIndexMatchesCard(item, card)) || null;
}

// An index entry that stands in for a Japanese print Scryfall lacks: an official gallery record, or a reviewed manual
// entry marked noScryfallJapanese (BRO #163 ファイレクシアのドラゴン・エンジン, a meld half Scryfall has in English only).
function jpIndexAddsJapanesePrint(item) {
  return item?.source === "mtg-jp-card-gallery" || item?.noScryfallJapanese === true;
}

// The Japanese printing the index adds for an English record (ZNR #336 has none on Scryfall), or null.
function indexedJapaneseVariant(card) {
  const indexed = jpIndexForCard(card);
  return jpIndexAddsJapanesePrint(indexed) && indexed.images?.normal && jpIndexImageMatchesCard(indexed, card) ? supplementalJpVariantForCard(card) : null;
}

function jpIndexImageMatchesCard(item, card) {
  if (!item || !card) return false;
  const cardScryfallId = card.id || card.scryfallId || "";
  if (item.scryfallId && cardScryfallId && item.scryfallId === cardScryfallId) return true;
  const cardSet = String(card.set || card.setCode || "").toLowerCase();
  const itemSet = String(item.setCode || "").toLowerCase();
  const cardNumber = String(card.collector_number || card.collectorNumber || "");
  const itemNumber = String(item.collectorNumber || "");
  return Boolean(cardSet && itemSet && cardNumber && itemNumber && cardSet === itemSet && cardNumber === itemNumber);
}

// Prepared Ancestral Recall: https://mtg-jp.com/reading/iwashowdeck/0039415/
function localizeJapaneseFaceNames(value) {
  const name = normalizeDisplayName(value);
  if (!name.includes("//") || !isJapanese(name) || name.includes("SP//dr")) return name;
  return name.split(/\s*\/\/\s*/).map(part =>
    isJapanese(part) ? part : (JP_STANDALONE_NAMES.get(normalizeCardName(part)) || (normalizeCardName(part) === "ancestral recall" ? "祖先の回想" : part))
  ).join(" // ");
}

// A printing can carry another name than its card: FCA #42 刃を咲かせる者、ナジーラ is printed as クラウド・ストライフ.
const PRINTED_NAME_BY_PRINT = new Map(MTG_JP_CARD_INDEX.filter(item => item.searchNames?.length)
  .map(item => [`${item.setCode}:${item.collectorNumber}`.toLowerCase(), item.searchNames[0]]));
function printedNameOf(card) {
  return PRINTED_NAME_BY_PRINT.get(`${card?.set || card?.setCode || ""}:${card?.collector_number || card?.collectorNumber || ""}`.toLowerCase()) || "";
}

function displayJaNamesForIndexItem(item) {
  // A card known by several Japanese names shows its main one (scripts/main-japanese-names.json).
  if (item?.mainJaName) return [item.mainJaName];
  const names = item?.jaNames || [];
  const cleanNames = names.map(stripJapaneseReadings).map(localizeJapaneseFaceNames).filter(Boolean);
  const japaneseNames = cleanNames.filter(isJapanese);
  const preferred = japaneseNames.length ? japaneseNames : cleanNames;
  return preferred.length ? sortJapaneseDisplayNames(preferred) : names.map(normalizeDisplayName);
}

function scoreJapaneseDisplayName(name) {
  const normalized = normalizeDisplayName(stripJapaneseReadings(name));
  const parts = String(normalized).split(/\s*\/\/\s*/).map(normalizeDisplayName).filter(Boolean);
  if (!parts.length) return 0;
  const japaneseParts = parts.filter(isJapanese).length;
  const latinParts = parts.filter((part) => /[A-Za-z]/.test(part)).length;
  const allFacesJapanese = parts.length > 1 && japaneseParts === parts.length;
  return (allFacesJapanese ? 10000 : 0) + japaneseParts * 1000 - latinParts * 200 - normalized.length * 0.01;
}

function sortJapaneseDisplayNames(names) {
  return [...names].sort((a, b) => scoreJapaneseDisplayName(b) - scoreJapaneseDisplayName(a));
}

function splitDisplayNamesForFaces(names, faceCount = 0) {
  const clean = sortJapaneseDisplayNames((names || []).map(normalizeDisplayName).filter(Boolean));
  if (!faceCount || faceCount <= 1) return clean;
  const expanded = [];
  clean.forEach((name) => {
    const parts = String(name).split(/\s*\/\/\s*/).map(normalizeDisplayName).filter(Boolean);
    if (parts.length > 1) expanded.push(...parts);
    else expanded.push(name);
  });
  return expanded.length >= faceCount ? expanded.slice(0, faceCount) : clean;
}

function joinedDisplayNameForFaces(faceNames, fallback = "") {
  const clean = (faceNames || []).map(normalizeDisplayName).filter(Boolean);
  return normalizeDisplayName(clean.length > 1 ? clean.join(" // ") : (clean[0] || fallback));
}

function applyJpIndexToCard(card) {
  const item = jpIndexForCard(card);
  if (!item) return card;
  const localizeDisplay = shouldLocalizeDisplay(card);
  // An entry without a picture (MH3 variants whose gallery image showed the regular card) only gives names.
  const localizeImage = jpIndexImageMatchesCard(item, card) && Boolean(item.images?.normal || item.image);
  const canUseJpImage = isJapaneseCard(card) || Boolean(card._supplementalJpVariant);
  const localizeTopImage = canUseJpImage && localizeImage;
  const itemNames = displayJaNamesForIndexItem(item);
  const preferredName = preferredIndexedJapaneseName(card);
  const rawDisplayJaNames = (preferredName && scoreJapaneseDisplayName(preferredName) > scoreJapaneseDisplayName(itemNames[0] || "") ? [preferredName] : itemNames).map(normalizeDisplayName);
  const faceCount = Array.isArray(card.card_faces) ? card.card_faces.length : 0;
  const faceJaNames = splitDisplayNamesForFaces(rawDisplayJaNames, faceCount);
  const displayJaNames = faceJaNames.length ? faceJaNames : rawDisplayJaNames;
  // Several names of a one-faced card are other translations, never its faces.
  const displayJaName = faceCount > 1 ? joinedDisplayNameForFaces(faceJaNames, rawDisplayJaNames[0] || card.jpName) : normalizeDisplayName(rawDisplayJaNames[0] || card.jpName);
  const faces = Array.isArray(card.card_faces) ? card.card_faces.map((face, index) => ({
    ...face,
    printed_name: normalizeDisplayName(localizeDisplay ? (faceJaNames[index] || displayJaNames[index] || face.printed_name) : face.printed_name),
    image_uris: localizeTopImage ? {
      ...(face.image_uris || {}),
      normal: index === 0 ? (item.images?.normal || face.image_uris?.normal) : (item.images?.back || face.image_uris?.normal),
    } : face.image_uris,
  })) : card.card_faces;
  return {
    ...card,
    lang: card.lang || (localizeDisplay ? "ja" : card.lang),
    image_uris: localizeTopImage && item.images?.normal ? { ...(card.image_uris || {}), normal: item.images.normal } : card.image_uris,
    jpName: displayJaName,
    jpAltName: normalizeDisplayName(faceJaNames[1] || displayJaNames[1] || ""),
    jpImage: localizeTopImage ? (item.images?.normal || item.image || "") : "",
    jpImages: localizeTopImage ? (item.images || null) : null,
    _jpImageExact: localizeTopImage,
    jpSourceUrl: item.sourceUrl || "",
    card_faces: faces,
    printed_name: normalizeDisplayName(localizeDisplay ? (displayJaName || card.printed_name) : card.printed_name),
    printed_type_line: card.printed_type_line || card.type_line,
  };
}

function applyJpIndexToCards(cards) {
  return cards.map(applyJpIndexToCard);
}

function supplementalJpVariantForCard(card) {
  const item = jpIndexForCard(card);
  if (!item || isJapaneseCard(card)) return null;
  const displayJaNames = displayJaNamesForIndexItem(item);
  if (!displayJaNames.length) return null;
  const sourceId = cardScryfallId(card);
  return applyJpIndexToCard({
    ...card,
    id: `${sourceId || item.scryfallId || item.oracleId || item.scryfallName}-jp-name`,
    lang: "ja",
    _preferJpDisplay: true,
    _supplementalJpVariant: true,
    _sourceScryfallId: sourceId,
  });
}

async function reviewedJapanesePrintsFor(card) {
  const oracleId = card?.oracle_id || card?.oracleId || "";
  try { return oracleId ? await (window.MtgCardImages?.reviewedJapanesePrints?.(oracleId) || []) : []; } catch { return []; }
}
function reviewedPrintMatches(item, card) {
  return String(card?.set || "").toLowerCase() === item.set && String(card?.collector_number || card?.collectorNumber || "") === item.number;
}
// A Japanese printing seen only in a reviewed shop image: the English print's data with the Japanese name and picture.
function reviewedJpVariantForCard(card, item) {
  const sourceId = cardScryfallId(card);
  const base = supplementalJpVariantForCard(card) || {
    ...card, id: `${sourceId}-jp-name`, lang: "ja", _preferJpDisplay: true, _supplementalJpVariant: true, _sourceScryfallId: sourceId,
    printed_name: item.printedName || card.printed_name, jpName: item.printedName || "",
  };
  return withReviewedJpImage({ ...base, _reviewedJpImage: item.url });
}
// The Japanese プロモスタンプ版: the stamped English print's own data (number, price) with the name and picture of the
// regular Japanese card, which it matches but for the stamp. Nothing is offered when the regular card has no Japanese print.
function stampedJpVariant(print, regular) {
  const sourceId = cardScryfallId(print), image = imageOf(regular), back = backImageOf(regular);
  return {
    ...print, id: `${sourceId}-jp-name`, lang: "ja", _preferJpDisplay: true, _supplementalJpVariant: true, _sourceScryfallId: sourceId,
    printed_name: nameOf(regular), printed_type_line: regular.printed_type_line || print.printed_type_line, printed_text: regular.printed_text,
    card_faces: regular.card_faces || print.card_faces, image_uris: regular.image_uris || (image ? { normal: image } : print.image_uris),
    jpName: regular.jpName || nameOf(regular), jpAltName: regular.jpAltName || "", jpImage: image, jpImages: { normal: image, back }, _jpImageExact: Boolean(image),
  };
}
function isRegularPrintOf(regular, print) {
  const base = stampedBasePrint(print);
  return Boolean(base) && regular.oracle_id === print.oracle_id && String(regular.set || "").toLowerCase() === base.set && String(regular.collector_number) === base.number;
}
async function stampedJpVariantFor(print) {
  const base = stampedBasePrint(print);
  if (!base || !print.oracle_id) return null;
  const result = await fetchScryfallSearch(`oracleid:${print.oracle_id} set:${base.set} cn:${JSON.stringify(base.number)} lang:ja`);
  let regular = result.ok ? result.data.data.find(item => item.lang === "ja" && isRegularPrintOf(item, print)) : null;
  if (regular) regular = applyJpIndexToCards([{ ...regular, _preferJpDisplay: true }])[0];
  else {
    const english = { ...print, id: "", scryfallId: "", set: base.set, collector_number: base.number }, indexed = jpIndexForCard(english);
    if (jpIndexAddsJapanesePrint(indexed) && indexed.images?.normal && jpIndexImageMatchesCard(indexed, english)) regular = supplementalJpVariantForCard(english);
  }
  return regular ? stampedJpVariant(print, regular) : null;
}
function withReviewedJpImage(card) {
  if (!card?._reviewedJpImage) return card;
  const url = card._reviewedJpImage;
  return { ...card, image_uris: { ...(card.image_uris || {}), normal: url }, jpImage: url, jpImages: { normal: url }, _jpImageExact: true };
}

function aliasTargetsForQuery(query, options = {}) {
  const key = normalizeAliasKey(query);
  if (!key) return [];
  const exactOnly = options.exactOnly === true;
  const limit = Number(options.limit || (exactOnly ? 20 : 12));
  const cacheKey = `${exactOnly ? "exact" : "partial"}:${limit}:${key}`;
  if (JP_ALIAS_TARGET_CACHE.has(cacheKey)) return JP_ALIAS_TARGET_CACHE.get(cacheKey);
  const manualTargets = CARD_NAME_ALIASES
    .filter(item => item.aliases.some(alias => normalizeAliasKey(alias) === key))
    .map(item => item.target)
    .filter(Boolean);
  const exactTargets = JP_ALIAS_TARGETS_EXACT.get(key) || [];
  const partialTargets = [];
  if (!exactOnly && key.length >= 2 && exactTargets.length < limit) for (const item of JP_CARD_SEARCH_INDEX) {
      const names = jpIndexNames(item);
      let partialHit = false;
      for (const name of names) {
        const nameKey = normalizeAliasKey(name);
        if (nameKey !== key && nameKey.includes(key)) partialHit = true;
      }
      const targets = jpIndexCardTitles(item);
      if (partialHit) partialTargets.push(...targets);
      if (partialTargets.length >= limit * 3) break;
  }
  const result = [...new Set([...manualTargets, ...exactTargets, ...partialTargets])].slice(0, limit);
  JP_ALIAS_TARGET_CACHE.set(cacheKey, result);
  return result;
}

function jpIndexNames(item) {
  const localizedNames = (item.jaNames || []).map(stripJapaneseReadings).map(localizeJapaneseFaceNames);
  // Search may match any face; identity and import matching still use card titles.
  // searchNames are extra printed names (楽園チョコボ for 極楽鳥) that find the card but are not shown as its name.
  return [...new Set([...(item.jaNames || []), ...(item.searchNames || []), ...(item.enNames || []), item.scryfallName,
    ...localizedNames.flatMap(name => [name, ...name.split(/\s*\/\/\s*/)])].filter(Boolean))];
}

function jpIndexNormalizedNames(item) {
  let names = JP_NORMALIZED_NAMES.get(item);
  if (!names) {
    names = jpIndexNames(item).map(normalizeAliasKey);
    JP_NORMALIZED_NAMES.set(item, names);
  }
  return names;
}

function jpIndexMatchesQuery(item, query, exactMatch = false) {
  const needle = normalizeAliasKey(query);
  if (!needle) return true;
  return jpIndexNormalizedNames(item).some(key => exactMatch ? key === needle : key.includes(needle));
}

function jpIndexMatchesSetFilter(item) {
  const setValue = String(els.searchSet?.value || "").trim();
  if (!setValue) return true;
  const needle = normalizeAliasKey(setValue);
  const candidates = [item.setCode, item.setNameJa, item.setName, item.setNameEn].filter(Boolean);
  return candidates.some(value => normalizeAliasKey(value).includes(needle));
}

function localSearchIndexMatches(query, exactMatch = false, limit = 16) {
  const matches = [];
  const needle = normalizeAliasKey(query);
  const isShortKanaNeedle = /^[\u3041-\u3093\u30a1-\u30f6\u30fc]{1,3}$/.test(needle);
  for (const item of JP_CARD_SEARCH_INDEX) {
    // セット指定はScryfall側の set: 条件で絞り込む。
    // ローカルDBは「日本語名から英語名/Oracle IDへ解決する」役割に寄せることで、
    // 代表収録版が別セットにあるカードでも、古いセット指定検索で拾えるようにする。
    const names = jpIndexNormalizedNames(item);
    if (needle && !names.some(key => exactMatch ? key === needle : key.includes(needle))) continue;
    const score = names.reduce((best, key) => {
      if (!needle) return Math.max(best, 1);
      if (key === needle) return Math.max(best, 100);
      if (key.startsWith(needle)) return Math.max(best, 70);
      if (isShortKanaNeedle && (key.endsWith(needle) || key.includes(`\u3001${needle}`) || key.includes(`//${needle}`))) return Math.max(best, 78);
      if (key.includes(needle)) return Math.max(best, 40);
      return best;
    }, 0) + (item.source === "mtg-jp-card-gallery" ? 8 : 0) + (item.scryfallId ? 4 : 0);
    matches.push({ item, score });
  }
  const seen = new Set();
  return matches
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item)
    .filter(item => {
      const key = item.oracleId || item.scryfallId || item.scryfallName || jpIndexNames(item)[0];
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}

function scryfallNameQuery(name) {
  return `!"${String(name || "").replaceAll('"', '\\"')}"`;
}

function buildLocalIndexScryfallQuery(items, filters) {
  const names = [...new Set(items.flatMap(jpIndexCardTitles).filter(Boolean))].slice(0, 8);
  if (names.length) return `(${names.map(scryfallNameQuery).join(" or ")}) ${filters}`.trim();
  const oracleIds = [...new Set(items.map(item => item.oracleId).filter(Boolean))].slice(0, 16);
  if (oracleIds.length) return `(${oracleIds.map(id => `oracleid:${id}`).join(" or ")}) ${filters}`.trim();
  return "";
}

// Scryfall rejects a query of about 1,000 characters or more (it cuts it and reports unclosed
// parentheses), so names are packed up to 800 characters (and 30 names) instead of a fixed count.
function buildLocalIndexScryfallQueryChunks(items, filters, options = {}) {
  const maxLength = Number(options.maxLength || 800);
  const maxNames = Number(options.nameChunkSize || 30);
  const oracleChunkSize = Number(options.oracleChunkSize || 16);
  const names = [...new Set(items.flatMap(jpIndexCardTitles).filter(Boolean))];
  const queries = [];
  const build = chunk => `(${chunk.map(scryfallNameQuery).join(" or ")}) ${filters}`.trim();
  let chunk = [];
  for (const name of names) {
    if (chunk.length && (chunk.length >= maxNames || build([...chunk, name]).length > maxLength)) {
      queries.push(build(chunk));
      chunk = [];
    }
    chunk.push(name);
  }
  if (chunk.length) queries.push(build(chunk));
  if (queries.length) return queries;
  const oracleIds = [...new Set(items.map(item => item.oracleId).filter(Boolean))];
  for (let i = 0; i < oracleIds.length; i += oracleChunkSize) {
    const chunk = oracleIds.slice(i, i + oracleChunkSize);
    if (chunk.length) queries.push(`(${chunk.map(id => `oracleid:${id}`).join(" or ")}) ${filters}`.trim());
  }
  return queries;
}

async function fetchLocalSearchCandidates(query, filters, exactMatch, maxCards = 30, onProgress = null) {
  const queryKey = normalizeAliasKey(query);
  const isShortJapaneseQuery = /^[\u3041-\u3093\u30a1-\u30f6\u30fc]{1,3}$/.test(queryKey);
  const localLimit = Number.isFinite(maxCards) ? (exactMatch ? 20 : Math.max(maxCards, isShortJapaneseQuery ? 80 : 48)) : Number.POSITIVE_INFINITY;
  const localItems = localSearchIndexMatches(query, exactMatch, localLimit);
  if (!localItems.length) return { cards: [], items: [], error: null };
  const queries = exactMatch
    ? [buildLocalIndexScryfallQuery(localItems, filters)].filter(Boolean)
    : buildLocalIndexScryfallQueryChunks(localItems, filters);
  if (!queries.length) return { cards: [], items: localItems, error: null };
  const localOrder = new Map(localItems.map((item, index) => [item, index]));
  const localByOracle = new Map(localItems.map(item => [item.oracleId, item]).filter(([key]) => key));
  const localByName = new Map();
  localItems.forEach(item => jpIndexCardTitles(item).forEach(name => localByName.set(normalizeCardName(name), item)));
  const cards = [];
  const seen = new Set();
  let lastError = null;
  const preferJpDisplay = isJapanese(query);
  const orderedCards = () => cards
    .map(card => ({
      card,
      item: localByOracle.get(card.oracle_id) || cardSearchNames(card).map(normalizeCardName).map(name => localByName.get(name)).find(Boolean) || null,
    }))
    .filter(entry => !exactMatch || cardNameMatchesExactly(applyJpIndexToCard(entry.card), query))
    .sort((a, b) => (localOrder.get(a.item) ?? 9999) - (localOrder.get(b.item) ?? 9999))
    .map(entry => (preferJpDisplay && entry.item ? { ...entry.card, _preferJpDisplay: true } : entry.card))
    .slice(0, maxCards);
  // Found by the name on one printing (クラウド・ストライフ): show that printing instead of the card's usual one.
  const printedItems = exactMatch ? [] : localItems.filter(item => (item.searchNames || []).some(name => normalizeAliasKey(name).includes(queryKey))
    && !(item.jaNames || []).some(name => normalizeAliasKey(name).includes(queryKey))).slice(0, 12);
  if (queryKey && printedItems.length) {
    const wantsJapanese = /\blang:ja\b/i.test(filters);
    const prints = printedItems.map(item => `(set:${item.setCode} cn:"${item.collectorNumber}")`).join(" or ");
    const result = await fetchScryfallSearch(`(${prints}) ${wantsJapanese ? `${stripLanguageFilter(filters)} (lang:ja or lang:en)` : filters}`.replace(/\s+/g, " ").trim(), { unique: "prints" });
    for (const item of result.ok ? printedItems : []) {
      const found = result.data.data.filter(card => card.oracle_id === item.oracleId);
      const card = wantsJapanese
        ? found.find(print => print.lang === "ja") || (found[0] && item.noScryfallJapanese ? supplementalJpVariantForCard(found[0]) : null)
        : found[0];
      if (!card || seen.has(card.oracle_id)) continue;
      seen.add(card.oracle_id);
      cards.push(card);
    }
  }
  for (const [queryIndex, scryfallQuery] of queries.entries()) {
    const result = await (exactMatch ? fetchScryfallSearch : fetchAllScryfallSearch)(scryfallQuery, exactMatch
      ? { unique: "prints", order: "released", dir: "desc" }
      : { unique: "cards", order: "name" });
    if (!result.ok) {
      lastError = result.error;
      continue;
    }
    for (const card of result.data.data || []) {
      const key = exactMatch ? card.id : (card.oracle_id || card.id);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      cards.push(card);
    }
    if (!exactMatch && cards.length >= maxCards) break;
    // Show what has arrived while the remaining name groups are still being fetched.
    if (onProgress && cards.length && queryIndex < queries.length - 1) onProgress(orderedCards());
    await new Promise(resolve => setTimeout(resolve, 80));
  }
  // A lang:ja search finds nothing for a print Scryfall lists in English only (BRO #163 ファイレクシアのドラゴン・エンジン),
  // so look up the English print with the other conditions and show it as the index's Japanese print.
  const missingJapanese = /\blang:ja\b/i.test(filters)
    ? localItems.filter(item => item.noScryfallJapanese && item.oracleId && !seen.has(exactMatch ? item.scryfallId : item.oracleId))
    : [];
  if (missingJapanese.length) {
    const englishFilters = `(${missingJapanese.map(item => `oracleid:${item.oracleId}`).join(" or ")}) ${stripLanguageFilter(filters)} lang:en`.replace(/\s+/g, " ").trim();
    const result = await fetchScryfallSearch(englishFilters, { unique: "prints" });
    if (result.ok) {
      for (const print of result.data.data || []) {
        const item = missingJapanese.find(entry => entry.scryfallId === print.id);
        const localized = item && supplementalJpVariantForCard(print);
        const key = exactMatch ? print.id : print.oracle_id;
        if (!localized || seen.has(key)) continue;
        seen.add(key);
        cards.push(localized);
      }
    } else lastError = result.error;
  }
  if (!cards.length && lastError) return { cards: [], items: localItems, error: lastError };
  return { cards: orderedCards(), items: localItems, error: null };
}

function buildSearchCandidates(query, filters, preferredLang = "", exactMatch = false) {
  // Without a card name the name and alias variants add nothing: they return the same cards again, and an advanced
  // search fetches every page of each (27 requests for カードテキスト「速攻」, enough to hit Scryfall's rate limit).
  const filterTerms = String(filters || "").trim();
  if (!String(query || "").trim() && filterTerms) {
    return /\blang:/.test(filterTerms) ? [filterTerms] : [...new Set([preferredLang ? `lang:${preferredLang} ${filterTerms}` : "", filterTerms].filter(Boolean))];
  }
  const searchTerms = [query, filters].filter(Boolean).join(" ");
  const shouldUseAliases = preferredLang === "ja" || exactMatch;
  const aliases = shouldUseAliases ? aliasTargetsForQuery(query, { exactOnly: exactMatch, limit: exactMatch ? 20 : 8 }) : [];
  const aliasSearches = aliases.flatMap(target => [
    `!"${String(target).replaceAll('"', '\\"')}" ${filters}`.trim(),
    exactMatch ? "" : `name:"${String(target).replaceAll('"', '\\"')}" ${filters}`.trim(),
  ]);
  const baseSearches = preferredLang === "ja"
    ? [`lang:ja ${searchTerms}`, `lang:ja name:"${query}" ${filters}`.trim(), searchTerms]
    : preferredLang === "en"
      ? [`lang:en name:"${String(query).replaceAll('"', '\\"')}" ${filters}`.trim(), `lang:en ${searchTerms}`, searchTerms]
      : [searchTerms];
  return [...new Set([...aliasSearches, ...baseSearches].filter(Boolean))];
}

function localIndexItemsForSet(setCode) {
  const normalizedSet = String(resolveSetInput(setCode) || setCode || "").trim().toLocaleLowerCase("en");
  if (!normalizedSet) return [];
  if (!jpItemsBySet) {
    jpItemsBySet = new Map();
    for (const item of JP_CARD_SEARCH_INDEX) {
      // A row that only adds a printed name repeats a card already listed.
      if (item.searchNames && !item.scryfallId) continue;
      const key = String(item.setCode || "").trim().toLocaleLowerCase("en");
      if (!jpItemsBySet.has(key)) jpItemsBySet.set(key, []);
      jpItemsBySet.get(key).push(item);
    }
  }
  return [...(jpItemsBySet.get(normalizedSet) || [])];
}

function hasLanguageFilter(filters) {
  return /\blang:[^\s)]+/i.test(String(filters || ""));
}

function collectorNumberSortValue(card) {
  const match = String(card?.collector_number || card?.collectorNumber || "").match(/^\d+/);
  return match ? Number(match[0]) : Number.MAX_SAFE_INTEGER;
}

function completeSetOverrideCards(setCode, cards) {
  const override = COMPLETE_SET_OVERRIDES[String(setCode || "").toLocaleLowerCase("en")];
  if (!override?.setSize) return cards || [];
  return (cards || []).filter(card => (
    String(card?.set || "").toLocaleLowerCase("en") === String(setCode || "").toLocaleLowerCase("en") &&
    collectorNumberSortValue(card) >= 1 &&
    collectorNumberSortValue(card) <= override.setSize
  ));
}

function isSetScopedCardSearch(query) {
  if (String(query || "").trim() || !els.searchSet?.value) return false;
  return Boolean(resolveSetInput(els.searchSet.value));
}

async function fetchCompleteSetCandidates(setCode, filters) {
  await jpIndexReady;
  const normalizedSet = resolveSetInput(setCode);
  const localItems = localIndexItemsForSet(normalizedSet);
  const normalizedFilters = String(filters || "").trim().replace(/\s+/g, " ");
  const neutralFilters = stripLanguageFilter(normalizedFilters);
  const setOnly = neutralFilters === `set:${normalizedSet}`;
  const setLanguageOnly = setOnly && hasLanguageFilter(normalizedFilters);
  // IDから取得したローカル補完カードは追加条件で絞り込まれていない。
  // セット単独または言語のみ追加の検索では、日本語DB未登録の収録カードも落とさず補完する。
  const localCards = setOnly
    ? await fetchScryfallCardsByIdChunks(localItems.map(item => item.scryfallId))
    : { cards: [], error: null };
  const liveResult = await fetchAllScryfallSearch(normalizedFilters, { unique: "cards", order: "name" });
  // Official Japanese prints may be available before Scryfall's Japanese records.
  // Keep every other search condition and only localize exact, verified prints.
  const officialPrints = new Map(localItems
    .filter(item => jpIndexAddsJapanesePrint(item) && item.images?.normal && item.jaNames?.length)
    .map(item => [String(item.collectorNumber), item]));
  const needsOfficialJapanese = /\blang:ja\b/i.test(normalizedFilters) && officialPrints.size > 0;
  const officialFallback = needsOfficialJapanese
    ? await fetchAllScryfallSearch(`${neutralFilters} lang:en`, { unique: "prints", order: "set" })
    : { ok: true, data: { data: [] }, error: null };
  const completeSetFallback = setLanguageOnly && COMPLETE_SET_OVERRIDES[normalizedSet]
    ? await fetchAllScryfallSearch(`set:${normalizedSet} lang:en`, { unique: "cards", order: "set" })
    : { ok: true, data: { data: [] }, error: null };
  const cards = [];
  const seen = new Set();
  const push = card => {
    if (!card) return;
    const key = card.id || `${card.oracle_id || card.name}:${card.set}:${card.collector_number}`;
    if (!key || seen.has(key)) return;
    seen.add(key);
    cards.push(card);
  };
  localCards.cards.forEach(push);
  if (liveResult.ok) (liveResult.data.data || []).forEach(push);
  const japanesePrints = new Set(cards.filter(isJapaneseCard).map(card => `${card.set}:${card.collector_number}`));
  if (officialFallback.ok) for (const card of officialFallback.data.data || []) {
    const item = officialPrints.get(String(card.collector_number));
    if (String(card.set).toLowerCase() !== normalizedSet || !item || japanesePrints.has(`${card.set}:${card.collector_number}`)) continue;
    if (item.oracleId ? item.oracleId !== card.oracle_id : item.scryfallName !== card.name) continue;
    push(supplementalJpVariantForCard(card));
  }
  if (completeSetFallback.ok) completeSetOverrideCards(normalizedSet, completeSetFallback.data.data).forEach(push);

  const orderById = new Map(localItems.map((item, index) => [item.scryfallId, index]));
  const orderByOracle = new Map(localItems.map((item, index) => [item.oracleId, index]).filter(([key]) => key));
  cards.sort((a, b) => {
    const numberOrder = collectorNumberSortValue(a) - collectorNumberSortValue(b);
    if (setOnly && numberOrder) return numberOrder;
    const aOrder = orderById.get(a.id) ?? orderByOracle.get(a.oracle_id) ?? Number.MAX_SAFE_INTEGER;
    const bOrder = orderById.get(b.id) ?? orderByOracle.get(b.oracle_id) ?? Number.MAX_SAFE_INTEGER;
    if (aOrder !== bOrder) return aOrder - bOrder;
    if (numberOrder) return numberOrder;
    return String(a.name || "").localeCompare(String(b.name || ""), "ja");
  });
  return {
    cards,
    error: liveResult.ok ? (completeSetFallback.error || localCards.error) : (liveResult.error || completeSetFallback.error || localCards.error),
    indexedCount: setOnly ? Math.max(localItems.length, COMPLETE_SET_OVERRIDES[normalizedSet]?.setSize || 0) : localItems.length,
  };
}

async function fetchSearchCandidates(query, filters, preferredLang, exactMatch, maxCards = 30, options = {}) {
  await jpIndexReady;
  const exhaustive = Boolean(options.exhaustive);
  const localizedSubtype = String(options.localizedSubtype || "").trim();
  const runSearch = exhaustive || !Number.isFinite(maxCards) ? fetchAllScryfallSearch : fetchScryfallSearch;
  const applyClientFilters = source => localizedSubtype
    ? (source || []).filter(card => cardMatchesLocalizedSubtype(card, localizedSubtype))
    : (source || []);
  const limitCards = source => Number.isFinite(maxCards) ? source.slice(0, maxCards) : source;
  const localMaxCards = maxCards;
  const setAliasCodes = exactMatch ? [] : setAliasCodesForQuery(query);
  if (setAliasCodes.length) {
    const setAliasQuery = buildSetAliasSearchQuery(setAliasCodes, filters);
    if (setAliasQuery) {
      const result = await runSearch(setAliasQuery, { unique: "cards", order: "name" });
      if (result.ok && result.data.data?.length) {
        const matches = applyClientFilters(result.data.data);
        if (matches.length) return { cards: limitCards(matches), error: null, source: "set-alias" };
      }
    }
  }
  let localFallbackCards = [];
  if (String(query || "").trim()) {
    const localResult = await fetchLocalSearchCandidates(query, filters, exactMatch, localMaxCards, exactMatch ? null : options.onProgress);
    if (localResult.cards.length) {
      const matches = applyClientFilters(localResult.cards);
      if (!exhaustive && (exactMatch || preferredLang === "ja")) {
        return { cards: limitCards(matches), error: null, source: "local" };
      }
      localFallbackCards = matches;
    }
  }
  const candidates = buildSearchCandidates(query, filters, preferredLang, exactMatch);
  const aliasCount = (preferredLang === "ja" || exactMatch) ? aliasTargetsForQuery(query, { exactOnly: exactMatch, limit: exactMatch ? 20 : 8 }).length : 0;
  const shouldCollectMany = aliasCount > 1;
  const cards = [];
  const seen = new Set();
  let lastError = null;
  for (const q of candidates) {
    // An advanced search reads every page. The first page is drawn at once; redrawing the growing list after every
    // later page made a 3,520-card search take 33 s, so later pages only update the loaded count until the end.
    let pagesSeen = 0;
    const onPage = exhaustive && options.onProgress
      ? pageCards => {
        if (pagesSeen++ === 0) options.onProgress(applyClientFilters([...cards, ...pageCards.filter(card => !seen.has(card.id))]));
        else options.onLoading?.(cards.length + pageCards.length);
      }
      : undefined;
    const result = await runSearch(q, { unique: "cards", onPage });
    if (result.ok) {
      const nameMatches = exactMatch ? result.data.data.filter(card => cardNameMatchesExactly(card, query)) : result.data.data;
      const matches = applyClientFilters(nameMatches);
      for (const card of matches) {
        if (!seen.has(card.id)) {
          seen.add(card.id);
          cards.push(card);
        }
      }
      if (!exhaustive && cards.length && (!shouldCollectMany || cards.length >= maxCards)) break;
    }
    lastError = result.error;
    if (shouldCollectMany) await new Promise(resolve => setTimeout(resolve, 60));
  }
  for (const card of localFallbackCards) {
    const key = card.id || card.oracle_id || card.name;
    if (key && !seen.has(key)) {
      seen.add(key);
      cards.push(card);
    }
  }
  return { cards: limitCards(cards), error: lastError };
}

function cardNameMatchesExactly(card, query) {
  const needle = normalizeCardName(query);
  const aliasNeedles = aliasTargetsForQuery(query, { exactOnly: true }).map(normalizeCardName);
  return Boolean(needle) && cardSearchNames(card).some(name => {
    const normalized = normalizeCardName(name);
    return normalized === needle || aliasNeedles.includes(normalized);
  });
}

function findExactOracleIds(cards, query) {
  const needle = normalizeCardName(query);
  const aliasNeedles = aliasTargetsForQuery(query, { exactOnly: true }).map(normalizeCardName);
  if (!needle) return [];
  return [...new Set(cards
    .filter(card => cardSearchNames(card).some(name => {
      const normalized = normalizeCardName(name);
      return normalized === needle || aliasNeedles.includes(normalized);
    }))
    .map(card => card.oracle_id)
    .filter(Boolean))];
}

async function fetchUnifiedPrints(oracleIds, extraFilters = "") {
  const prints = [];
  const neutralFilters = stripLanguageFilter(extraFilters);
  for (const oracleId of oracleIds) {
    for (const lang of ["ja", "en"]) {
      const result = await fetchAllScryfallSearch(`oracleid:${oracleId} lang:${lang} ${neutralFilters}`.trim(), { order: "released", dir: "desc" });
      if (result.ok) prints.push(...result.data.data);
      await new Promise(resolve => setTimeout(resolve, 80));
    }
  }
  return [...new Map(prints.map(card => [card.id, card])).values()];
}

function sortUnifiedPrints(cards) {
  return [...cards].sort((a, b) => {
    const dateOrder = String(b.released_at || "").localeCompare(String(a.released_at || ""));
    if (dateOrder) return dateOrder;
    const printOrder = `${a.set || ""}:${a.collector_number || ""}`.localeCompare(
      `${b.set || ""}:${b.collector_number || ""}`, undefined, { numeric: true }
    );
    if (printOrder) return printOrder;
    return (a.lang === "ja" ? 0 : 1) - (b.lang === "ja" ? 0 : 1);
  });
}

async function fetchCounterparts(cards, targetLang, extraFilters = "") {
  const uniqueCards = [];
  const seen = new Set();
  for (const card of cards) {
    const key = card.oracle_id || card.name;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    uniqueCards.push(card);
    if (uniqueCards.length >= 8) break;
  }

  const counterparts = [];
  const neutralFilters = stripLanguageFilter(extraFilters);
  // Japanese card text exists only on Japanese prints, so an English lookup with it can never match.
  if (targetLang !== "ja" && /o:"[^"]*[぀-ヿ㐀-鿿]/.test(neutralFilters)) return counterparts;
  for (const card of uniqueCards) {
    const exactName = String(card.name || "").replaceAll('"', '\\"');
    if (!exactName) continue;
    const result = await fetchScryfallSearch(`!\"${exactName}\" lang:${targetLang} ${neutralFilters}`.trim());
    if (result.ok && result.data.data[0]) counterparts.push(result.data.data[0]);
    await new Promise(resolve => setTimeout(resolve, 80));
  }
  return counterparts;
}

// Each card is followed by its other-language print when one was fetched. Every card is kept;
// the result list shows 50 at a time.
function mergeLanguageResults(primaryCards, counterpartCards) {
  const peers = new Map(counterpartCards.map(card => [card.oracle_id || card.name, card]));
  const merged = [];
  const usedIds = new Set();
  const push = card => {
    if (!card || usedIds.has(card.id)) return;
    usedIds.add(card.id);
    merged.push(card);
  };

  for (const card of primaryCards) {
    push(card);
    const key = card.oracle_id || card.name;
    if (peers.has(key)) { push(peers.get(key)); peers.delete(key); }
  }
  peers.forEach(push);
  return merged;
}

function renderSearchResults(append = false) {
  const previousScroll = els.searchResults.scrollTop;
  const oldButtons = [...els.searchResults.querySelectorAll(".search-result")];
  const groups = new Map();
  for (const card of state.searchResults) {
    const key = card._setScopedResult
      ? `${String(card.set || "").toLocaleLowerCase("en")}:${card.collector_number || card.id || card.name}`
      : card.oracle_id || card.name;
    if (!groups.has(key)) groups.set(key, { key, card, cards: [] });
    const group = groups.get(key);
    const preferredLanguage = $("#searchLanguage")?.value || state.defaultCardLanguage;
    if (card.lang === preferredLanguage && group.card.lang !== preferredLanguage) group.card = card;
    if (preferredLanguage === "en" && group.card.lang === "en") group.card = { ...group.card, _preferJpDisplay: false };
    group.cards.push(card);
  }
  state.searchGroups = [...groups.values()];
  const visibleGroups = state.searchGroups.slice(0, searchRenderLimit);
  const html = (group, index) => `
    <button class="search-result" data-index="${index}">
      <img ${localizedImageAttrs(group.card)} src="${esc(imageOf(group.card))}" alt="" loading="lazy" decoding="async">
      <span><strong>${esc(nameOf(group.card))}</strong><small><span class="language-tag">日英版</span>${printedNameOf(group.card) ? `カード上の名前：${esc(printedNameOf(group.card))} · ` : ""}${altNameOf(group.card) ? `${esc(altNameOf(group.card))} · ` : ""}タップして別イラストを選択</small></span>
    </button>`;
  if (!append) els.searchResults.innerHTML = visibleGroups.map(html).join("");
  else els.searchResults.insertAdjacentHTML("beforeend", visibleGroups.slice(oldButtons.length).map((group, index) => html(group, index + oldButtons.length)).join(""));
  els.searchResults.scrollTop = previousScroll;
  $("#moreSearchResults").hidden = visibleGroups.length >= state.searchGroups.length;
  $("#moreSearchResults").textContent = `さらに50件表示（${visibleGroups.length} / ${state.searchGroups.length}件）`;
  updateClearSearchResultsButton();
}

function updateClearSearchResultsButton() {
  if (!els.clearSearchResults) return;
  const hasResults =
    (state.searchResults?.length || 0) > 0 ||
    (state.searchGroups?.length || 0) > 0 ||
    Boolean(els.searchResults?.innerHTML.trim());
  els.clearSearchResults.disabled = !hasResults;
}

function clearSearchResults() {
  ++searchRequestId;
  els.searchButton.disabled = false;
  searchRenderLimit = 50;
  $("#moreSearchResults").hidden = true;
  state.searchResults = [];
  state.searchGroups = [];
  if (els.searchResults) els.searchResults.innerHTML = "";
  if (els.searchStatus) els.searchStatus.textContent = "検索結果をクリアしました";
  updateClearSearchResultsButton();
  showToast("検索結果をクリアしました");
}

let variantPickerRequestId = 0;
// Set when a print was picked in the print picker: the card dialog's × then goes back to the picker (where it was scrolled to).
let returnToVariantPicker = null;
function setVariantPickerReturn(value) {
  returnToVariantPicker = value;
  const back = $("#cardBackToVariants");
  if (back) back.hidden = !value;
}
let cardLanguageRequestId = 0;
async function openCardDialog(card, mode = "collection", ownedId = null) {
  ++cardDialogRequestId;
  ++cardLanguageRequestId;
  setVariantPickerReturn(null);
  state.selectedCard = card;
  state.cardDialogMode = mode;
  if (els.cardDeckUsage) els.cardDeckUsage.open = false;
  if (els.manualPricePanel) els.manualPricePanel.open = false;
  els.cardDialog.querySelector("form")?.classList.toggle("card-purchase-mode", mode === "purchase");
  $("#addPurchaseButton").textContent = mode === "purchase" ? "購入予定に追加" : "購入候補";
  $("#addPurchaseButton").classList.toggle("ghost", mode !== "purchase");
  $("#purchaseQuantity").value = 1;
  state.selectedOwnedId = ownedId;
  state.selectedOwnedFormEmpty = false;
  state.cardVariants = [];
  state.variantRenderLimit = VARIANT_RENDER_LIMIT;
  hideInlineStatus(els.cardActionStatus);
  $("#cardLanguageStatus").hidden = true;
  els.addCardToDeckButton.hidden = mode !== "deck";
  document.querySelectorAll(".card-deck-targets").forEach(element => element.hidden = mode !== "deck");
  els.cardVariants.replaceChildren();
  renderSelectedVariant();
  els.cardDialog.showModal();
  void refreshOpenedCardPrice(selectedOwnedCard());
  // Opening a card never fetches or renders its complete print gallery.
  if (!ownedId && !["set", "scanner"].includes(mode)) {
    const preferredLanguage = (mode === "purchase" ? "" : $(mode === "deck" ? "#deckSearchLanguage" : "#searchLanguage")?.value) || state.defaultCardLanguage;
    if (card.lang !== preferredLanguage) await changeCardLanguage(preferredLanguage, { automatic: true });
  }
}

function sameCardPrint(a, b) {
  return a.oracle_id === b.oracle_id && a.set === b.set && String(a.collector_number) === String(b.collector_number);
}

async function changeCardLanguage(lang, { automatic = false } = {}) {
  const card = state.selectedCard;
  const request = ++cardLanguageRequestId;
  if (card && card.lang === lang && card._chosenLanguage && card._chosenLanguage !== lang) {
    // Back to the language of the printing shown, after another language was chosen without its own printing.
    selectCardKeepingForm({ ...card, _chosenLanguage: lang });
    $("#cardLanguageStatus").hidden = true;
    return;
  }
  if (!card || !CARD_LANGUAGE_LABELS.has(lang) || card.lang === lang) {
    setCardLanguageSelect(card ? cardFormLanguage(card, null) : "en");
    $("#cardLanguageStatus").hidden = true;
    return;
  }
  const dialogRequest = cardDialogRequestId;
  const status = $("#cardLanguageStatus");
  status.hidden = false;
  status.textContent = "選択した言語の画像を確認中…";
  // Keep the form's language consistent with its actual card while loading.
  setCardLanguageSelect(cardFormLanguage(card, null));
  let peer = state.cardVariants.find(item => item.lang === lang && sameCardPrint(item, card));
  if (!peer && lang === "ja") {
    peer = indexedJapaneseVariant(card);
  }
  if (!peer && card.oracle_id) {
    const result = await fetchScryfallSearch(`oracleid:${card.oracle_id} set:${card.set} cn:${JSON.stringify(String(card.collector_number))} lang:${lang}`);
    if (result.ok) peer = result.data.data.find(item => item.lang === lang && sameCardPrint(item, card));
  }
  if (!peer && lang === "ja") {
    const reviewed = (await reviewedJapanesePrintsFor(card)).find(item => reviewedPrintMatches(item, card));
    if (reviewed) peer = reviewedJpVariantForCard(card, reviewed);
  }
  if (!peer && lang === "ja") peer = await stampedJpVariantFor(card).catch(() => null);
  if (request !== cardLanguageRequestId || dialogRequest !== cardDialogRequestId || !els.cardDialog.open || state.selectedCard !== card) return;
  if (!peer && lang === "ja" && automatic) {
    status.textContent = "日本語版が見つかりませんでした。この収録版の表示言語を維持します。";
    return;
  }
  if (!peer) {
    // Scryfall has no image of this printing in that language: the copy is registered in it with the current image.
    // Registered as 日本語, the copy takes its Japanese name from the app's Japanese card index when it has one.
    selectCardKeepingForm({ ...(lang === "ja" ? applyJpIndexToCards([{ ...card, _preferJpDisplay: true }])[0] : card), _chosenLanguage: lang });
    status.hidden = false;
    status.textContent = `${cardLanguageLabel(lang)}版の画像が見つからないため、今の画像のまま${cardLanguageLabel(lang)}として登録します。`;
    return;
  }
  selectCardKeepingForm({ ...withReviewedJpImage(applyJpIndexToCards([{ ...peer, _preferJpDisplay: lang === "ja" }])[0]), _chosenLanguage: lang });
  status.hidden = true;
}

function selectCardKeepingForm(card) {
  const purchaseQuantity = $("#purchaseQuantity").value;
  const kept = { condition: els.cardCondition.value, finish: els.cardFinish.value, location: els.cardLocation.value };
  selectVariant(card);
  $("#purchaseQuantity").value = purchaseQuantity;
  els.cardCondition.value = kept.condition;
  els.cardFinish.value = kept.finish;
  els.cardLocation.value = kept.location;
  followFormOwnedLot();
}

// Opening the picker puts focus on the picker itself, so ← does not start with a focus ring.
function showCardVariantPicker() {
  const dialog = $("#cardVariantDialog");
  dialog.showModal();
  dialog.querySelector(".dialog-card")?.focus({ preventScroll: true });
  return dialog;
}

async function openCardVariantPicker() {
  els.variantSetQuery.value = "";
  els.variantFilter.value = state.selectedCard.lang === "ja" ? "ja" : "en";
  showCardVariantPicker();
  await loadCardVariantLanguage();
}

function reopenCardVariantPicker() {
  const saved = returnToVariantPicker || {};
  setVariantPickerReturn(null);
  const dialog = showCardVariantPicker();
  if (!state.cardVariants.length) { loadCardVariantLanguage(); return; }
  renderVariantGallery();
  dialog.scrollTop = saved.dialogScroll || 0;
  const form = dialog.querySelector(".dialog-card");
  if (form) form.scrollTop = saved.formScroll || 0;
}

async function loadCardVariantLanguage() {
  const request = ++variantPickerRequestId;
  const dialogRequest = cardDialogRequestId;
  const card = state.selectedCard;
  const lang = els.variantFilter.value;
  state.variantRenderLimit = VARIANT_RENDER_LIMIT;
  state.showNoLanguagePrints = false;
  state.cardVariants = [];
  els.variantCount.textContent = "";
  els.cardVariants.innerHTML = '<span class="muted">収録版を読み込み中…</span>';
  try {
    const variants = await fetchPrintsForLanguage(card, lang);
    if (request !== variantPickerRequestId || dialogRequest !== cardDialogRequestId || !$("#cardVariantDialog").open) return;
    state.cardVariants = variants;
    renderVariantGallery();
  } catch (error) {
    if (request === variantPickerRequestId && $("#cardVariantDialog").open) els.cardVariants.textContent = readableErrorMessage(error, "収録版を読み込めませんでした。通信状態を確認してください");
  }
}

// Magic Online and Arena versions (PRM #83864) are not cards one can hold, so they are left out, unless the card exists
// only there or that version is the one open.
function withoutDigitalPrints(prints, card) {
  const kept = prints.filter(print => !print.digital || cardScryfallId(print) === cardScryfallId(card));
  return kept.some(print => !print.digital) ? kept : prints;
}
async function fetchPrintsForLanguage(card, lang) {
    const query = card.oracle_id ? `oracleid:${card.oracle_id}` : `!${JSON.stringify(card.name)}`;
    const result = await fetchAllScryfallSearch(`${query} lang:${lang}`, { order: "released", dir: "desc" });
    if (!result.ok && result.error?.status !== 404) throw new Error("収録版を取得できませんでした。言語を選び直すか、もう一度開いてください。");
    let variants = result.ok ? [...result.data.data] : [];
    // Official Japanese gallery records can precede Scryfall's Japanese prints.
    if (lang === "ja" && MTG_JP_CARD_INDEX.some(row => row.oracleId === card.oracle_id && jpIndexAddsJapanesePrint(row))) {
      const english = await fetchAllScryfallSearch(`${query} lang:en`, { order: "released", dir: "desc" });
      for (const print of english.ok ? english.data.data : []) {
        const indexed = jpIndexForCard(print);
        if (!jpIndexAddsJapanesePrint(indexed) || !indexed.images?.normal || !jpIndexImageMatchesCard(indexed, print)) continue;
        const localized = supplementalJpVariantForCard(print);
        if (localized && !variants.some(item => sameCardPrint(item, localized))) variants.push(localized);
      }
    }
    // Reviewed shop images add Japanese printings that Scryfall lists in English only (store and box promos).
    const reviewed = lang === "ja" ? (await reviewedJapanesePrintsFor(card)).filter(item => !variants.some(variant => reviewedPrintMatches(item, variant))) : [];
    if (reviewed.length) {
      const english = await fetchAllScryfallSearch(`${query} lang:en`, { order: "released", dir: "desc" });
      for (const print of english.ok ? english.data.data : []) {
        const item = reviewed.find(entry => reviewedPrintMatches(entry, print));
        if (item) variants.push(reviewedJpVariantForCard(print, item));
      }
    }
    if (card.lang === lang && !variants.some(item => sameCardPrint(item, card))) variants.unshift(card);
    const unique = new Map();
    for (const item of variants) if (item.lang === lang) unique.set(`${item.set}:${item.collector_number}`, item);
    const localized = applyJpIndexToCards(sortUnifiedPrints([...unique.values()]).map(item => ({ ...item, _preferJpDisplay: lang === "ja" }))).map(withReviewedJpImage);
    if (lang !== "ja") return withoutDigitalPrints(localized, card);
    // Printings without a Japanese record (Dragon's Maze split cards, English-only Secret Lairs) follow with their
    // English pictures, so every printing can be picked here; 言語 can then be set to 日本語 by hand.
    const english = await fetchAllScryfallSearch(`${query} lang:en`, { order: "released", dir: "desc" });
    const englishPrints = english.ok ? withoutDigitalPrints(english.data.data, card) : [];
    // Each stamped promo follows its regular Japanese card. An own Japanese record on Scryfall would win.
    const printKey = print => `${print.set}:${print.collector_number}`, stamped = new Map();
    for (const print of englishPrints) {
      if (!stampedBasePrint(print) || result.data?.data?.some(item => printKey(item) === printKey(print))) continue;
      const regular = localized.find(item => isRegularPrintOf(item, print));
      if (regular) stamped.set(printKey(print), { regular, card: stampedJpVariant(print, regular) });
    }
    const japanese = localized.filter(item => !stamped.has(printKey(item)))
      .flatMap(item => [item, ...[...stamped.values()].filter(entry => entry.regular === item).map(entry => entry.card)]);
    const others = englishPrints.filter(print => !unique.has(printKey(print)) && !stamped.has(printKey(print)));
    return [...japanese, ...sortUnifiedPrints(others).map(print => ({ ...print, _noLanguagePrint: lang }))];
}

function ownedCardForVariant(card, preferredId = state.selectedOwnedId) {
  const selectedId = cardScryfallId(card);
  if (!selectedId) return null;
  if (preferredId) {
    const pinned = state.collection.find(item => item.id === preferredId && item.scryfallId === selectedId);
    if (pinned) return pinned;
  }
  return state.collection.find(item => item.scryfallId === selectedId) || null;
}

function selectedOwnedQuantity() {
  return Number(selectedOwnedCard()?.quantity || 0);
}

function selectedOwnedCard() {
  const selectedId = cardScryfallId(state.selectedCard);
  if (!selectedId || state.selectedOwnedFormEmpty) return null;
  const owned = ownedCardForVariant(state.selectedCard);
  if (owned && state.selectedOwnedId !== owned.id) state.selectedOwnedId = owned.id;
  return owned;
}

function isSameOwnedCardName(card, item) {
  if (!card || !item) return false;
  const oracleId = card.oracle_id || card.oracleId || "";
  const itemOracleId = item.oracle_id || item.oracleId || "";
  if (oracleId && itemOracleId) return oracleId === itemOracleId;
  const name = normalizeCardName(card.name);
  return Boolean(name && name === normalizeCardName(item.name));
}

function sameCardNameOwnedTotal(card, collection) {
  return collection.reduce((sum, item) => {
    const quantity = Number(item.quantity || 0);
    return sum + (isSameOwnedCardName(card, item) && Number.isFinite(quantity) ? Math.max(0, quantity) : 0);
  }, 0);
}

const COLLECTION_CHIP_GROUPS = ["collectionColor", "collectionColorRange", "collectionMana", "collectionType"];

function showSameNameCollection() {
  if (!state.selectedCard) return;
  const ids = ["collectionFilter", "collectionSetFilter", "collectionFormat", "collectionPriceFilter", "collectionFavoriteGroup", "collectionSetQuery"];
  if (!state.sameNamePreviousFilters) state.sameNamePreviousFilters = {
    values: Object.fromEntries(ids.map(id => [id, $("#" + id).value])),
    chips: Object.fromEntries(COLLECTION_CHIP_GROUPS.map(id => [id, filterChipValues($("#" + id))])),
    favorites: els.collectionFavoritesOnly.checked
  };
  state.sameNameCollectionCard = { name: state.selectedCard.name, oracleId: state.selectedCard.oracle_id || state.selectedCard.oracleId || "", label: nameOf(state.selectedCard) };
  ids.forEach(id => { $("#" + id).value = ""; });
  resetCollectionChipFilters();
  els.collectionFavoritesOnly.checked = false;
  els.cardDialog.close();
  $("#individualCollection").hidden = false; $("#setCollection").hidden = true;
  document.querySelectorAll("[data-collection-mode]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.collectionMode === "individual")));
  showView("collection");
  showFilteredCollection();
  $("#sameNameCollectionBanner").scrollIntoView({ block: "center", behavior: "smooth" });
}

function clearSameNameCollection(restore = true) {
  if (restore && state.sameNamePreviousFilters) {
    Object.entries(state.sameNamePreviousFilters.values).forEach(([id, value]) => { $("#" + id).value = value; });
    Object.entries(state.sameNamePreviousFilters.chips).forEach(([id, values]) => setFilterChipValues($("#" + id), values));
    els.collectionFavoritesOnly.checked = state.sameNamePreviousFilters.favorites;
  }
  state.sameNameCollectionCard = null;
  state.sameNamePreviousFilters = null;
}

function updateCardOwnedActions() {
  const total = $("#sameNameOwnedTotal");
  if (total) total.textContent = `${sameCardNameOwnedTotal(state.selectedCard, state.collection).toLocaleString("ja-JP")}枚`;
  renderCardDeckUsage();
  const owned = selectedOwnedCard();
  const hidden = state.cardDialogMode === "deck" || !owned;
  if (els.favoriteCardButton) els.favoriteCardButton.hidden = true;
  if (els.manualPricePanel) els.manualPricePanel.hidden = hidden;
  if (els.manualPriceInput && owned && document.activeElement !== els.manualPriceInput) {
    const manual = priceCacheEntryForCard(owned, "manual");
    els.manualPriceInput.value = manual?.valueJpy != null ? String(Math.round(Number(manual.valueJpy))) : "";
  }
  if (els.clearManualPriceButton) els.clearManualPriceButton.disabled = hidden || !priceCacheEntryForCard(owned, "manual");
  if (els.purchasePriceInput && owned && document.activeElement !== els.purchasePriceInput) els.purchasePriceInput.value = purchasePriceOf(owned) ?? "";
  if (els.clearPurchasePriceButton) els.clearPurchasePriceButton.disabled = hidden || purchasePriceOf(owned) == null;
  renderCardPurchaseSummary(owned);
  els.deleteCardButton.hidden = hidden;
  if (els.refreshCardPriceButton) {
    els.refreshCardPriceButton.hidden = hidden;
    els.refreshCardPriceButton.disabled = hidden;
    const updatedAt = owned ? selectedPriceUpdatedAtForCard(owned) : 0;
    els.refreshCardPriceButton.textContent = updatedAt ? "価格を再取得" : "価格を取得";
  }
  if (!owned) { renderFavoriteGroupPanel(); return; }
  const priceDate = selectedPriceUpdatedAtForCard(owned);
  $("#cardPriceShort").textContent = yenValueOf(owned) != null ? `${formatYen(yenValueOf(owned))} / 枚` : "価格なし";
  $("#cardPriceSummary").textContent = `${cardPriceLabel(owned)} / ${priceSourceDetailLabel(owned)}${priceDate ? ` / 更新：${new Date(priceDate).toLocaleString("ja-JP")}` : ""}`;
  if (els.favoriteCardButton) {
    els.favoriteCardButton.classList.toggle("active", owned.favorite === true);
    els.favoriteCardButton.textContent = owned.favorite ? "★ お気に入り" : "☆ お気に入り";
    els.favoriteCardButton.setAttribute("aria-pressed", owned.favorite ? "true" : "false");
  }
  renderFavoriteGroupPanel();
}

function collectionSortLabel(mode) {
  return { name: "名前", color: "色", mana: "マナ", type: "タイプ", value: "資産額", unitPrice: "単価" }[mode] || mode;
}

function saveCollectionSortStack() {
  appStorage.setItem(KEYS.collectionSortStack, JSON.stringify(state.collectionSortStack));
}

function collectionTypeRank(card) {
  const type = String(card.typeLine || card.type_line || "");
  const groups = ["Creature", "Instant", "Sorcery", "Artifact", "Enchantment", "Planeswalker", "Battle", "Land"];
  const index = groups.findIndex(group => type.includes(group));
  return index >= 0 ? index : groups.length;
}

function collectionColorRank(card) {
  const type = String(card.typeLine || card.type_line || "");
  if (type.includes("Land")) return "0";
  const identity = card.colorIdentity || card.color_identity || card.colors || [];
  if (!identity.length) return "0";
  if (identity.length > 1) return `8-${identity.slice().sort().join("")}`;
  const order = { W: "1", U: "2", B: "3", R: "4", G: "5" };
  return order[identity[0]] || "9";
}

function collectionSortValue(card, mode) {
  if (mode === "name") return normalizeCardName(nameOf(card));
  if (mode === "color") return collectionColorRank(card);
  if (mode === "mana") return Number(card.manaValue ?? card.cmc ?? 0);
  if (mode === "type") return collectionTypeRank(card);
  if (mode === "value") return yenValueOf(card) == null ? Number.POSITIVE_INFINITY : -yenValueOf(card);
  if (mode === "unitPrice") return unitYenValueOf(card) == null ? Number.POSITIVE_INFINITY : -unitYenValueOf(card);
  return "";
}

function compareCollectionItems(a, b) {
  const stack = Array.isArray(state.collectionSortStack) ? state.collectionSortStack : [];
  for (const mode of [...stack].reverse()) {
    const av = collectionSortValue(a.card, mode);
    const bv = collectionSortValue(b.card, mode);
    const result = typeof av === "number" || typeof bv === "number"
      ? Number(av) - Number(bv)
      : String(av).localeCompare(String(bv), "ja");
    if (result) return result;
  }
  return a.index - b.index;
}

function sortedCollectionCards(cards) {
  if (!state.collectionSortStack?.length) return cards;
  const indexById = new Map(state.collection.map((card, index) => [card.id, index]));
  return cards.map(card => ({ card, index: indexById.get(card.id) ?? 0 })).sort(compareCollectionItems).map(item => item.card);
}

function updateCollectionSortUi() {
  const stack = Array.isArray(state.collectionSortStack) ? state.collectionSortStack : [];
  els.collectionSortStatus.textContent = stack.length
    ? `ソート：${stack.map(collectionSortLabel).join(" → ")}`
    : "ソートなし";
}

function applyCollectionSort(mode) {
  const stack = Array.isArray(state.collectionSortStack) ? state.collectionSortStack : [];
  const alreadyActive = stack.includes(mode);
  state.collectionSortStack = stack.filter(item => item !== mode);
  if (!alreadyActive) state.collectionSortStack.push(mode);
  saveCollectionSortStack();
  resetCollectionRenderLimit();
  renderCollection();
  showToast(`${collectionSortLabel(mode)}順を反映しました`);
}

function resetCollectionSortOrder() {
  state.collectionSortStack = [];
  saveCollectionSortStack();
  resetCollectionRenderLimit();
  renderCollection();
  showToast("コレクションのソートを初期化しました");
}

function moveOwnedCard(cardId, direction, visibleIds = []) {
  const orderedIds = visibleIds.length ? visibleIds : state.collection.map(card => card.id);
  const visibleIndex = orderedIds.indexOf(cardId);
  const targetId = orderedIds[visibleIndex + direction];
  if (!targetId) return;
  const fromIndex = state.collection.findIndex(card => card.id === cardId);
  const movingCard = state.collection[fromIndex];
  if (!movingCard) return;
  state.collection.splice(fromIndex, 1);
  const targetIndex = state.collection.findIndex(card => card.id === targetId);
  if (targetIndex < 0) {
    state.collection.splice(fromIndex, 0, movingCard);
    return;
  }
  state.collection.splice(direction > 0 ? targetIndex + 1 : targetIndex, 0, movingCard);
  if (state.collectionSortStack?.length) {
    state.collectionSortStack = [];
    saveCollectionSortStack();
  }
  persist();
  renderCollection();
  showToast("コレクションの並び順を変更しました");
}

function reorderOwnedCard(sourceId, targetId) {
  if (!sourceId || !targetId || sourceId === targetId) return false;
  const fromIndex = state.collection.findIndex(card => card.id === sourceId);
  const toIndex = state.collection.findIndex(card => card.id === targetId);
  if (fromIndex < 0 || toIndex < 0) return false;
  const movingCard = state.collection[fromIndex];
  state.collection[fromIndex] = state.collection[toIndex];
  state.collection[toIndex] = movingCard;
  if (state.collectionSortStack?.length) {
    state.collectionSortStack = [];
    saveCollectionSortStack();
  }
  persist();
  return true;
}

function endCollectionPress() {
  if (collectionPressState?.timer) window.clearTimeout(collectionPressState.timer);
  collectionPressState = null;
}

function finishCollectionReorderMode() {
  collectionReorderMode = false;
  collectionReorderSelection = null;
  document.body.classList.remove("collection-reordering");
}

function handleCollectionReorderClick(button) {
  const targetId = button.dataset.id;
  if (!collectionReorderSelection || targetId === collectionReorderSelection) {
    finishCollectionReorderMode();
    renderCollection();
    showToast("並び替えを解除しました");
    return;
  }
  const moved = reorderOwnedCard(collectionReorderSelection, targetId);
  finishCollectionReorderMode();
  renderCollection();
  showToast(moved ? "コレクションの並び順を変更しました" : "並び替えできませんでした");
}

function startCollectionReorderFromLongPress(button) {
  if (!collectionPressState || collectionPressState.button !== button) return;
  collectionPressState = null;
  collectionReorderMode = true;
  collectionReorderSelection = button.dataset.id;
  suppressNextCollectionCardClick = true;
  document.body.classList.add("collection-reordering");
  button.classList.add("collection-reorder-selected");
  showToast("移動先のカードを選んでください");
}

function attachCollectionCardHandlers(button, card) {
  button.dataset.id = card.id;
  button.classList.toggle(
    "collection-reorder-selected",
    collectionReorderMode && collectionReorderSelection === card.id,
  );
  button.addEventListener("click", () => {
    if (suppressNextCollectionCardClick) {
      suppressNextCollectionCardClick = false;
      if (collectionReorderMode && button.dataset.id !== collectionReorderSelection) {
        handleCollectionReorderClick(button);
      }
      return;
    }
    if (collectionReorderMode) {
      handleCollectionReorderClick(button);
      return;
    }
    openOwnedCard(card);
  });
  button.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (collectionReorderMode) return;
    endCollectionPress();
    collectionPressState = {
      button,
      startX: event.clientX,
      startY: event.clientY,
      timer: window.setTimeout(() => startCollectionReorderFromLongPress(button), 450),
    };
  });
  button.addEventListener("pointermove", event => {
    if (!collectionPressState || collectionPressState.button !== button) return;
    if (Math.hypot(
      event.clientX - collectionPressState.startX,
      event.clientY - collectionPressState.startY,
    ) > 18) {
      endCollectionPress();
    }
  });
  button.addEventListener("pointerup", endCollectionPress);
  button.addEventListener("pointercancel", endCollectionPress);
  button.addEventListener("lostpointercapture", endCollectionPress);
  button.addEventListener("contextmenu", event => event.preventDefault());
  button.addEventListener("dragstart", event => event.preventDefault());
}

function initialCardOwnedQuantity(mode, quantity) {
  return mode === "scanner" ? Math.max(1, quantity) : quantity;
}

// A language the user just chose wins over the saved lot: reviewed and index-only Japanese printings share the English
// print's Scryfall ID, so both languages find the same lot. Tapping the Japanese result (BRO #163) must open in
// Japanese even when an English copy is saved.
function cardFormLanguage(card, owned) {
  return card._chosenLanguage || (card._reviewedJpImage || card._supplementalJpVariant ? "ja" : "") || owned?.language || (CARD_LANGUAGE_LABELS.has(card.lang) ? card.lang : "other");
}

function renderSelectedVariant() {
  const card = state.selectedCard;
  const owned = selectedOwnedCard();
  const backImage = backImageOf(card);
  els.cardPreview.innerHTML = `<div class="card-detail-preview"><div class="card-detail-images${backImage ? " two-faces" : ""}"><img class="card-detail-image" role="button" tabindex="0" title="別イラスト・収録版を選ぶ" ${localizedImageAttrs(card)} src="${esc(imageOf(card))}" alt="${esc(nameOf(card))}">${backImage ? `<img class="card-detail-image card-detail-back" role="button" tabindex="0" title="別イラスト・収録版を選ぶ" ${localizedImageAttrs(card, 1)} src="${esc(backImage)}" alt="${esc(altNameOf(card) || nameOf(card))} 裏面">` : ""}</div><div><span class="eyebrow">${esc((card.set || "").toUpperCase())} #${esc(card.collector_number)}${stampName(card) ? ` · ${stampName(card)}版` : ""} · ${displayLanguageLabel(card)}</span>${reservedBadge(card)}<h2>${esc(nameOf(card))}</h2><p class="muted">${printedNameOf(card) ? `カード上の名前：${esc(printedNameOf(card))}<br>` : ""}${altNameOf(card) ? `${esc(altNameOf(card))}<br>` : ""}${esc(typeOf(card))}</p></div></div>`;
  els.cardQuantity.value = initialCardOwnedQuantity(state.cardDialogMode, selectedOwnedQuantity());
  els.cardCondition.value = normalizeCardCondition(owned?.condition || "NM");
  els.cardFinish.value = owned?.finish || defaultCardFinish(card);
  setCardLanguageSelect(cardFormLanguage(card, owned));
  els.cardLocation.value = owned?.location || "";
  // A language chosen in the picker can differ from the remembered lot: show the lot the form names.
  if (owned && !ownedLotMatchesForm(owned)) { followFormOwnedLot(); return; }
  updateCardOwnedActions();
}

// The 日本語 lists (card screen and deck editor) show Japanese printings only. Printings with no Japanese picture (English
// promos, Dragon's Maze split cards, English-only Secret Lairs, bundle and serialized prints) never appear there by
// themselves, not even when nothing else is listed or one of them is the chosen printing: only the button brings them in.
function japanesePrintView(all, showMissing) {
  const localized = all.filter(card => !card._noLanguagePrint);
  const missing = all.length - localized.length;
  return { variants: showMissing ? all : localized, localized, missing };
}

function missingPrintToggle(missing, showMissing) {
  return `<button type="button" class="variant-missing-toggle ghost" data-variant-missing="${showMissing ? "hide" : "show"}" aria-expanded="${showMissing}">${showMissing ? "英語版の画像しかない版を隠す" : `英語版の画像しかない${missing}版を表示`}</button>`;
}

function emptyPrintListText(setQuery, missing) {
  if (missing) return setQuery ? `「${setQuery}」の日本語版は見つかりませんでした` : "このカードの日本語版は見つかりませんでした";
  return setQuery ? `「${setQuery}」に一致する収録版がありません` : "該当する収録版がありません";
}

function renderVariantGallery() {
  const lang = els.variantFilter.value;
  const setQuery = els.variantSetQuery.value.trim();
  const matching = filterPrintsBySetQuery(state.cardVariants.filter(card => !lang || card.lang === lang || card._noLanguagePrint === lang), setQuery);
  const showMissing = state.showNoLanguagePrints;
  const { variants, localized, missing } = japanesePrintView(matching, showMissing);
  const visibleVariants = variants.slice(0, state.variantRenderLimit || VARIANT_RENDER_LIMIT);
  const jaCount = state.cardVariants.filter(card => card.lang === "ja").length;
  const enCount = state.cardVariants.filter(card => card.lang === "en").length;
  els.variantCount.textContent = lang ? `${localized.length}版${missing ? `（ほかに英語版の画像のみ ${missing}版）` : ""}` : `${state.cardVariants.length}版（日${jaCount}・英${enCount}）`;
  const missingToggle = missing && visibleVariants.length === variants.length ? missingPrintToggle(missing, showMissing) : "";
  const emptyText = variants.length ? "" : `<span class="muted variant-empty">${esc(emptyPrintListText(setQuery, missing))}</span>`;
  els.cardVariants.innerHTML = `${emptyText}${visibleVariants.map(card => `
    <button type="button" class="variant-option ${card.id === state.selectedCard.id ? "selected" : ""}" data-id="${card.id}" aria-label="${esc(nameOf(card))} ${(card.set || "").toUpperCase()} ${card.collector_number || ""} ${displayLanguageLabel(card)}">
      <img ${localizedImageAttrs(card)} src="${esc(imageOf(card))}" alt="" loading="lazy" decoding="async"><span>${actualLanguageLabel(card)} · ${esc((card.set || "").toUpperCase())} #${esc(card.collector_number || "")}${stampName(card) ? `<small>${stampName(card)}版</small>` : ""}${card._noLanguagePrint ? "<small>日本語版の画像なし</small>" : ""}</span>
    </button>`).join("")}${visibleVariants.length < variants.length ? `<button type="button" class="variant-option variant-more" data-variant-more="1"><span>さらに表示<br>${variants.length - visibleVariants.length}版</span></button>` : ""}${missingToggle}`;
  els.cardVariants.querySelector("[data-variant-missing]")?.addEventListener("click", event => {
    state.showNoLanguagePrints = event.currentTarget.dataset.variantMissing === "show";
    renderVariantGallery();
  });
  els.cardVariants.querySelectorAll("button[data-id]").forEach(button => button.addEventListener("click", () => {
    const card = state.cardVariants.find(item => item.id === button.dataset.id);
    if (card) { const picker = $("#cardVariantDialog"); setVariantPickerReturn({ dialogScroll: picker.scrollTop, formScroll: picker.querySelector(".dialog-card")?.scrollTop || 0 }); ++cardLanguageRequestId; selectVariant(["ja", "en"].includes(card.lang) ? { ...card, _chosenLanguage: card.lang } : card); $("#cardLanguageStatus").hidden = true; $("#cardVariantDialog").close(); }
  }));
  els.cardVariants.querySelector("[data-variant-more]")?.addEventListener("click", () => {
    state.variantRenderLimit = Number(state.variantRenderLimit || VARIANT_RENDER_LIMIT) + VARIANT_RENDER_LIMIT;
    renderVariantGallery();
  });
}

function updateVariantSelectionUi() {
  const selectedId = state.selectedCard?.id || "";
  els.cardVariants?.querySelectorAll(".variant-option[data-id]").forEach(button => {
    button.classList.toggle("selected", Boolean(selectedId) && button.dataset.id === selectedId);
  });
}

// Each owned lot is one print with one 仕様/状態/言語/保管場所. The card form edits only the lot
// those fields name, so changing Foil (or any of them) never rewrites a different lot.
function ownedLotMatchesForm(item) {
  return normalizeCardCondition(item.condition) === normalizeCardCondition(els.cardCondition.value) &&
    (item.finish || "normal") === (els.cardFinish.value || "normal") &&
    (item.language || els.cardLanguage.value) === els.cardLanguage.value &&
    String(item.location || "").trim() === els.cardLocation.value.trim();
}
function formOwnedLot() {
  const selectedId = cardScryfallId(state.selectedCard);
  if (!selectedId) return null;
  const lots = state.collection.filter(item => item.scryfallId === selectedId && ownedLotMatchesForm(item));
  return lots.find(item => item.id === state.selectedOwnedId) || lots[0] || null;
}
function followFormOwnedLot() {
  const lot = formOwnedLot();
  state.selectedOwnedId = lot?.id || null;
  state.selectedOwnedFormEmpty = !lot;
  els.cardQuantity.value = initialCardOwnedQuantity(state.cardDialogMode, Number(lot?.quantity || 0));
  updateCardOwnedActions();
}

function selectVariant(card) {
  state.selectedCard = card;
  state.selectedOwnedFormEmpty = false;
  const owned = ownedCardForVariant(card);
  state.selectedOwnedId = owned?.id || null;
  renderSelectedVariant();
  updateVariantSelectionUi();
}

function cardIllustrationKey(card) {
  return card.illustration_id || card.illustrationId || (card.card_faces || []).map(face => face.illustration_id || "").filter(Boolean).join("/");
}
function ownedArtworkTotals(cards) {
  const totals = new Map();
  for (const card of cards) {
    const key = ownedArtworkKey(card);
    if (key) totals.set(key, (totals.get(key) || 0) + Math.max(0, Number(card.quantity) || 0));
  }
  // Do not report a partial count while matching lots still lack artwork metadata.
  for (const card of cards) {
    if (cardIllustrationKey(card) || !(Number(card.quantity) > 0)) continue;
    for (const other of cards) {
      if (card.language === other.language && ((card.oracleId && card.oracleId === other.oracleId) || (card.name && card.name === other.name))) totals.delete(ownedArtworkKey(other));
    }
  }
  return totals;
}
function ownedArtworkKey(card) {
  const art = cardIllustrationKey(card);
  const name = card.oracleId || card.oracle_id || card.name;
  return art && name && card.language ? JSON.stringify([name, art, card.language]) : "";
}
function compactCard(card) {
  return {
    illustrationId: cardIllustrationKey(card), illustrationMetadataVersion: 1,
    id: uid(), scryfallId: cardScryfallId(card), oracleId: card.oracle_id || "", name: card.name || "", printedName: nameOf(card) || card.printed_name || "",
    set: (card.set || "").toUpperCase(), setName: card.set_name || "", collectorNumber: card.collector_number || "",
    typeLine: card.type_line || "", printedTypeLine: card.printed_type_line || "", image: imageOf(card),
    manaCost: card.mana_cost || card.card_faces?.map(face => face.mana_cost).filter(Boolean).join(" // ") || "",
    legalities: card.legalities || null,
    manaValue: Number(card.cmc || 0), colors: cardColorsFromApi(card), colorIdentity: card.color_identity || [], metadataVersion: 1,
    finishes: Array.isArray(card.finishes) ? card.finishes : [], foil: card.foil === true, nonfoil: card.nonfoil === true,
    priceUsd: card.prices?.usd || null, priceUsdFoil: card.prices?.usd_foil || null, priceUsdEtched: card.prices?.usd_etched || null,
    priceUsdSource: card.prices?.usd ? "scryfall" : "", priceUsdFoilSource: card.prices?.usd_foil ? "scryfall" : "", priceUsdEtchedSource: card.prices?.usd_etched ? "scryfall" : "",
    priceUsdFromEnglish: false, priceUsdFoilFromEnglish: false, priceUsdEtchedFromEnglish: false, priceUpdatedAt: Date.now(),
    quantity: Math.max(1, Number(els.cardQuantity.value || 1)), condition: normalizeCardCondition(els.cardCondition.value),
    finish: els.cardFinish.value, language: els.cardLanguage.value, location: els.cardLocation.value.trim(), favorite: false, favoriteGroupIds: [], addedAt: Date.now(),
  };
}

// A non-English printing has no dollar price of its own on Scryfall; the English printing's, filled in by
// hydrateEnglishPriceFallbacks, stays when the lot is edited instead of being replaced by the empty one.
const ENGLISH_PRICE_FIELDS = [["priceUsd", "priceUsdSource", "priceUsdFromEnglish"], ["priceUsdFoil", "priceUsdFoilSource", "priceUsdFoilFromEnglish"], ["priceUsdEtched", "priceUsdEtchedSource", "priceUsdEtchedFromEnglish"]];
function keepEnglishPriceFallback(lot, before) {
  for (const [field, source, fromEnglish] of ENGLISH_PRICE_FIELDS) {
    if ((lot[field] == null || lot[field] === "") && before[fromEnglish] === true && before[field] != null && before[field] !== "") {
      lot[field] = before[field]; lot[source] = before[source]; lot[fromEnglish] = true;
    }
  }
  return lot;
}

async function saveSelectedCardQuantity() {
  const target = Number(els.cardQuantity.value || 0);
  const owned = formOwnedLot();
  if (!Number.isFinite(target) || !Number.isInteger(target) || target < 0) {
    showInlineStatus(els.cardActionStatus, "所持枚数は0以上の整数で入力してください", { sticky: true });
    return;
  }
  if (target === 0 && !owned) {
    showInlineStatus(els.cardActionStatus, "0枚のため追加していません。1枚以上を指定して保存してください。", { sticky: true });
    showToast("追加する枚数を1枚以上にしてください");
    return;
  }
  const previousCollection = structuredClone(state.collection);
  const previousOwnedId = state.selectedOwnedId;
  const previousFormEmpty = state.selectedOwnedFormEmpty;
  try {
    if (target <= 0) {
      if (owned) state.collection = state.collection.filter(card => card.id !== owned.id);
      state.selectedOwnedId = null;
      state.selectedOwnedFormEmpty = true;
    } else {
      const incoming = compactCard(state.selectedCard);
      incoming.quantity = target;
      if (owned) {
        const before = { ...owned };
        Object.assign(owned, incoming, {
          id: owned.id,
          quantity: target,
          favorite: owned.favorite || false,
          favoriteGroupIds: Array.isArray(owned.favoriteGroupIds) ? owned.favoriteGroupIds : [],
          addedAt: owned.addedAt || incoming.addedAt,
        });
        keepEnglishPriceFallback(owned, before);
        state.selectedOwnedId = owned.id;
        state.selectedOwnedFormEmpty = false;
      } else {
        state.collection.unshift(incoming);
        state.selectedOwnedId = incoming.id;
        state.selectedOwnedFormEmpty = false;
      }
    }
    if (!(await persist(["collection"]))) {
      showInlineStatus(els.cardActionStatus, "別の画面で保存された内容があったため、この変更は保存していません。最新の内容を確認して、もう一度保存してください。", { sticky: true });
      return;
    }
  } catch (error) {
    state.collection = previousCollection;
    state.selectedOwnedId = previousOwnedId;
    state.selectedOwnedFormEmpty = previousFormEmpty;
    const reason = error?.name === "QuotaExceededError" ? "端末の保存領域が不足しています" : `保存処理でエラーが発生しました（${error?.name || "不明"}）`;
    showInlineStatus(els.cardActionStatus, `保存できませんでした：${reason}。入力した枚数は変更せず、再度お試しください。`, { sticky: true });
    showToast(`保存できませんでした：${reason}`, { sticky: true });
    return;
  }
  renderCollection();
  if (state.editingDeck && els.deckDialog.open) renderDeckEditor();
  els.cardQuantity.value = selectedOwnedQuantity();
  updateCardOwnedActions();
  showInlineStatus(els.cardActionStatus, `${nameOf(state.selectedCard)}をコレクションに保存しました`);
  showToast("所持枚数を保存しました");
}

function collectionCardMatchesText(card, query) {
  const normalizedQuery = normalizeCardName(query);
  if (!normalizedQuery) return true;
  // Compact owned rows may have English-only names and no card_faces. Resolve aliases locally.
  const indexItems = [
    JP_INDEX_BY_ORACLE_ID.get(card.oracleId || card.oracle_id || ''),
    JP_INDEX_BY_SCRYFALL_ID.get(card.scryfallId || card.id || ''),
    JP_INDEX_BY_EN_NAME.get(normalizeCardName(card.name || '')),
    JP_INDEX_BY_EN_NAME.get(normalizeCardName(String(card.name || '').split('//')[0])),
  ].filter(Boolean);
  const names = [card.name, card.printedName, card.printed_name, card.jpName,
    ...(card.card_faces || card.cardFaces || []).flatMap(face => [face.name, face.printed_name, face.printedName]),
    ...indexItems.flatMap(item => [item.scryfallName, ...(item.jaNames || []), ...(item.enNames || [])]),
    card.setName, card.typeLine, card.printedTypeLine, card.location];
  return normalizeCardName(names.filter(Boolean).join(' ')).includes(normalizedQuery);
}

// Scryfall leaves colors off double-faced cards, on the card itself, and keeps them on each face.
function cardColorsFromApi(card) {
  if (Array.isArray(card?.colors)) return card.colors;
  return [...new Set((card?.card_faces || []).flatMap(face => face.colors || []))];
}

// Double-faced cards saved before v363 hold no colors, so their color identity stands in until the next refresh.
function collectionCardColors(card) {
  const colors = Array.isArray(card.colors) ? card.colors : [];
  if (colors.length || !String(card.typeLine || "").includes(" // ")) return colors;
  return Array.isArray(card.colorIdentity) ? card.colorIdentity : [];
}

function collectionMatchesColors(card, selected, range) {
  const colors = collectionCardColors(card);
  const inSelection = !selected.length || colors.some(color => selected.includes(color)) || (colors.length === 0 && selected.includes("C"));
  if (range === "mono") return inSelection && (colors.length === 1 || (colors.length === 0 && selected.includes("C")));
  if (range === "multi") return inSelection && colors.length > 1;
  return inSelection;
}

// The set view passes one color, mana and type; the collection passes lists.
function collectionMatchesCardFilters(card, { color = "", mana = "", type = "", colors = color && color !== "M" ? [color] : [], colorRange = color === "M" ? "multi" : "any", manas = mana ? [mana] : [], types = type ? [type] : [], set = "", format = "" } = {}) {
  const manaValue = Number(card.manaValue || 0);
  const typeLine = String(card.typeLine || "").toLowerCase();
  return collectionMatchesColors(card, colors, colorRange)
    && (!manas.length || manas.some(mana => mana === "7+" ? manaValue >= 7 : manaValue === Number(mana)))
    && (!types.length || types.some(type => typeLine.includes(type.toLowerCase())))
    && (!set || normalizeSetCode(card.set) === set)
    && (!format || card.legalities?.[format] === "legal");
}

function collectionExpansionGroups(cards, knownSets, oldestFirst = false) {
  const byCode = new Map(knownSets.map(set => [normalizeSetCode(set.code), set]));
  const groups = new Map();
  for (const card of cards) {
    const code = normalizeSetCode(card.set);
    if (!groups.has(code)) {
      const set = byCode.get(code) || { code, name: card.setName || code.toUpperCase() || "不明なセット", released_at: card.releasedAt || "" };
      groups.set(code, { code, set, cards: [] });
    }
    groups.get(code).cards.push(card);
  }
  return [...groups.values()].sort((a, b) => {
    const ad = String(a.set.released_at || ""), bd = String(b.set.released_at || "");
    if (!ad || !bd) return Number(!ad) - Number(!bd) || a.code.localeCompare(b.code);
    return (oldestFirst ? ad.localeCompare(bd) : bd.localeCompare(ad)) || a.code.localeCompare(b.code);
  });
}

// Inside one expansion, cards go by collector number ("12" before "100", "12a" right after "12"); copies with the
// same number keep the order they came in. Used only while no 並び替え is chosen.
function compareCollectorNumbers(a, b) {
  return String(a?.collectorNumber || "").localeCompare(String(b?.collectorNumber || ""), "en", { numeric: true });
}
function sortExpansionGroupsByNumber(groups) {
  return groups.map(group => ({ ...group, cards: group.cards.map((card, index) => ({ card, index })).sort((a, b) => compareCollectorNumbers(a.card, b.card) || a.index - b.index).map(item => item.card) }));
}

function updateCollectionSetFilter(knownSets) {
  const select = $("#collectionSetFilter");
  const selected = select.value;
  const groups = collectionExpansionGroups(state.collection, knownSets);
  const options = `<option value="">すべて</option>` + groups.map(group => `<option value="${esc(group.code)}">${esc(setCatalogLabel(group.set, knownSets))}</option>`).join("");
  if (select.innerHTML !== options) { select.innerHTML = options; select.value = selected; }
  $("#collectionSetSelected").textContent = select.value ? selectedOptionText(select) : "指定なし";
  const query = $("#collectionSetQuery").value;
  const matches = groups.filter(group => setMatchesPickerQuery(group.set, query));
  $("#collectionSetOptions").innerHTML = matches.length ? matches.map(group => `<button type="button" class="set-picker-option ${group.code === select.value ? "active" : ""}" data-collection-set="${esc(group.code)}"><span>${esc(setCatalogLabel(group.set, knownSets))}</span><small>${esc(group.code.toUpperCase())} · ${esc(group.set.released_at || "")}</small></button>`).join("") : '<p class="muted">一致する所持セットがありません</p>';
}

function renderCollection() {
  if (!$("#setCollection").hidden) { renderSetCatalog(); if (setBrowser.code && !setBrowser.loading) renderSetCards(); }
  const knownSets = getAllKnownSets();
  updateCollectionSetFilter(knownSets);
  // 表示 holds both the look (詳細 / イラスト) and the grouping: "detail-set", "images-set-oldest" and so on.
  const grouping = collectionViewGrouping(state.collectionViewMode);
  const groupBySet = grouping === "set" || grouping === "set-oldest";
  const format = $("#collectionFormat").value;
  const setFilter = $("#collectionSetFilter").value;
  $("#sameNameCollectionBanner").hidden = !state.sameNameCollectionCard;
  $("#sameNameCollectionLabel").textContent = state.sameNameCollectionCard ? `${state.sameNameCollectionCard.label} の所持カード（同名合計 ${sameCardNameOwnedTotal(state.sameNameCollectionCard, state.collection)}枚）` : "";
  const query = els.collectionFilter.value.trim().toLowerCase();
  const colors = filterChipValues(els.collectionColor);
  const colorRange = filterChipValues($("#collectionColorRange"))[0] || "any";
  const manas = filterChipValues(els.collectionMana);
  const types = filterChipValues(els.collectionType);
  const priceFilter = els.collectionPriceFilter.value;
  const favoritesOnly = els.collectionFavoritesOnly.checked;
  const favoriteGroupId = els.collectionFavoriteGroup?.value || "";
  const underFour = $("#collectionUnderFour").checked;
  // Foil only: the same check as the Foil / Etched marker, so Etched and foil-only prints count too.
  const foilOnly = $("#collectionFoilOnly").checked;
  const reservedOnly = $("#collectionReservedOnly").checked;
  const artworkTotals = underFour ? ownedArtworkTotals(state.collection) : new Map();
  let cards = state.collection.filter(card => {
    const textMatch = collectionCardMatchesText(card, query);
    const cardMatch = collectionMatchesCardFilters(card, { colors, colorRange, manas, types, set: setFilter, format });
    const yenValue = yenValueOf(card);
    const priceMatch = !priceFilter
      || (priceFilter === "priced" && yenValue != null)
      || (priceFilter === "missing" && yenValue == null)
      || (priceFilter === "english" && selectedPriceUsesEnglish(card))
      || (priceFilter === "over10000" && yenValue != null && yenValue >= 10000)
      || (priceFilter === "over50000" && yenValue != null && yenValue >= 50000);
    const favoriteMatch = (!favoritesOnly || card.favorite === true) && favoriteGroupMatch(card, favoriteGroupId);
    const artworkQuantity = artworkTotals.get(ownedArtworkKey(card)) || 0;
    return (!foilOnly || cardFinishKind(card)) && (!reservedOnly || isReservedCard(card)) && (!underFour || (artworkQuantity >= 1 && artworkQuantity < 4 && Number(card.quantity) > 0)) && (!state.sameNameCollectionCard || isSameOwnedCardName(state.sameNameCollectionCard, card)) && textMatch && cardMatch && priceMatch && favoriteMatch;
  });
  cards = sortedCollectionCards(cards);
  collectionShownCards = cards;
  let expansionGroups = groupBySet ? collectionExpansionGroups(cards, knownSets, grouping === "set-oldest") : [];
  if (groupBySet && !state.collectionSortStack?.length) expansionGroups = sortExpansionGroupsByNumber(expansionGroups);
  if (groupBySet) cards = expansionGroups.flatMap(group => group.cards);
  const groupStarts = new Map(expansionGroups.map(group => [group.cards[0].id, group]));
  const groupHeading = card => {
    const group = groupStarts.get(card.id);
    // The heading opens the expansion in セット別.
    return group ? `<h3 class="collection-expansion-heading"><button type="button" class="collection-expansion-open" data-open-set="${esc(group.set.code || group.code)}" aria-label="${esc(setCatalogLabel(group.set, knownSets))}をセット別で開く"><span>${esc(setCatalogLabel(group.set, knownSets))}<small>${esc(group.code.toUpperCase())} · ${esc(group.set.released_at || "発売日不明")} · ${group.cards.length}件 / ${group.cards.reduce((sum, item) => sum + Number(item.quantity || 0), 0)}枚</small></span><b aria-hidden="true">›</b></button></h3>` : "";
  };
  updateCollectionSortUi();
  if (groupBySet && !state.collectionSortStack?.length) els.collectionSortStatus.textContent = "ソートなし（エキスパンション内はカードNo順）";
  updateCollectionFilterSummary();
  const unknownFormat = format ? state.collection.filter(card => !card.legalities?.[format]).length : 0;
  $("#collectionFormatStatus").hidden = !unknownFormat;
  $("#collectionFormatStatus").textContent = unknownFormat ? `使用可否が未取得の${unknownFormat}件は表示対象外です。オンライン時に自動取得します。` : "";
  els.totalCards.textContent = state.collection.reduce((sum, card) => sum + Number(card.quantity), 0);
  els.uniqueCards.textContent = state.collection.length;
  const valuedCards = state.collection.map(yenValueOf).filter(value => value != null);
  els.collectionValue.textContent = state.fx.usdJpy && valuedCards.length ? formatYen(valuedCards.reduce((sum, value) => sum + value, 0)) : "--";
  renderCollectionGain();
  const priceSourceText = cardTraderToken() ? " · CardTrader優先" : "";
  els.priceStatus.textContent = state.fx.updatedAt ? `USD/JPY ${state.fx.usdJpy.toFixed(2)} · ${state.fx.source === "auto" ? new Date(state.fx.updatedAt).toLocaleDateString("ja-JP") + "更新" : "概算"}${priceSourceText}` : "為替取得中";
  if (document.activeElement !== els.usdJpyRate) els.usdJpyRate.value = state.fx.usdJpy || "";
  els.fxHelp.textContent = state.fx.usdJpy ? `現在の換算レート：1 USD = ${state.fx.usdJpy.toFixed(2)}円（${state.fx.source === "auto" ? "自動取得" : "手動・概算"}）` : "為替を取得できない場合に手動で変更できます。";
  updateCardTraderSettingsUi();
  const hiddenMode = state.collectionViewMode === "hidden";
  const imageMode = String(state.collectionViewMode).startsWith("image");
  if (els.collectionPriceDisplayMode) els.collectionPriceDisplayMode.value = state.collectionPriceDisplayMode;
  updateCollectionPriceModeUi();
  els.collectionList.className = imageMode ? "collection-image-grid" : "item-list";
  if (hiddenMode) {
    els.collectionList.innerHTML = `<div class="empty">コレクション一覧は非表示です。表示方法から「詳細表示」または「イラスト表示」を選んでください。</div>`;
    return;
  }
  if (!cards.length) { els.collectionList.innerHTML = `<div class="empty">${state.collection.length ? "条件に合うカードがありません" : "検索から最初のカードを追加しましょう"}</div>`; return; }
  const renderLimit = Math.max(collectionPageSize(), Number(state.collectionRenderLimit || collectionPageSize()));
  const visibleCards = cards.slice(0, renderLimit);
  const hasMore = visibleCards.length < cards.length;
  const canCollapse = Number.isFinite(collectionPageSize()) && renderLimit > collectionPageSize();
  const loadMoreButton = hasMore
    ? `<button type="button" class="collection-load-more" data-collection-load-more>さらに表示（${visibleCards.length.toLocaleString("ja-JP")} / ${cards.length.toLocaleString("ja-JP")}）</button>`
    : "";
  const collapseButton = canCollapse
    ? `<button type="button" class="collection-load-more collection-collapse" data-collection-collapse>表示を減らす（先頭${collectionPageSize().toLocaleString("ja-JP")}件に戻す）</button>`
    : "";
  if (imageMode) {
    els.collectionList.innerHTML = visibleCards.map(card => `${groupHeading(card)}
      <button type="button" class="collection-image-card ${cardFinishClass(card)}" data-id="${card.id}" aria-label="${esc(nameOf(card))}${cardFinishKind(card) ? `（${cardFinishKind(card) === "foil" ? "Foil" : "Etched"}）` : ""}の詳細を開く">
        <img ${localizedImageAttrs(card)} src="${esc(card.image)}" alt="" loading="lazy">
        <span class="collection-qty-badge">×${Number(card.quantity || 0)}</span>${stampBadge(card)}${cardFinishBadge(card)}${reservedBadge(card)}
        ${collectionPriceDisplayValue(card) != null ? `<span class="collection-price-badge">${esc(collectionPriceLabel(card, true))}</span>` : ""}
      </button>`).join("") + loadMoreButton + collapseButton;
  els.collectionList.querySelectorAll(".collection-image-card").forEach(button => {
    const card = state.collection.find(item => item.id === button.dataset.id);
    attachCollectionCardHandlers(button, card);
  });
  attachCollectionLoadMoreHandler();
    return;
  }
  const visibleIds = cards.map(card => card.id);
  const indexById = new Map(cards.map((card, index) => [card.id, index]));
  els.collectionList.innerHTML = visibleCards.map(card => {
    const index = indexById.get(card.id) ?? 0;
    return `
    ${groupHeading(card)}<article class="list-item" data-id="${card.id}">
      <button class="collection-card-open" type="button" aria-label="${esc(nameOf(card))}の詳細を開く">
        <span class="collection-thumb-wrap ${cardFinishClass(card)}"><img class="thumb" ${localizedImageAttrs(card)} src="${esc(card.image)}" alt="" loading="lazy"><span class="collection-qty-badge">×${Number(card.quantity || 0)}</span>${cardFinishBadge(card)}</span>
        <span class="item-main"><strong>${esc(nameOf(card))}${reservedBadge(card)}</strong><small>${esc(card.set)} #${esc(card.collectorNumber)}${stampName(card) ? ` · ${stampName(card)}` : ""} · ${esc(normalizeCardCondition(card.condition))} · ${cardFinishText(card)}${card.metadataVersion ? ` · MV ${esc(card.manaValue)}` : ""}</small><span class="asset-value">${esc(collectionPriceLabel(card))}</span>${favoriteGroupNames(card).map(name => `<span class="chip">★ ${esc(name)}</span>`).join("")}${card.location ? `<span class="chip">${esc(card.location)}</span>` : ""}</span>
      </button>
      <div class="item-actions"><button class="tiny move-owned-up" aria-label="${esc(nameOf(card))}を前へ移動" ${groupBySet || index === 0 ? "disabled" : ""}>↑</button><button class="tiny move-owned-down" aria-label="${esc(nameOf(card))}を後へ移動" ${groupBySet || index === cards.length - 1 ? "disabled" : ""}>↓</button><button class="tiny minus" aria-label="1枚減らす">−</button><span class="qty-pill">×${card.quantity}</span><button class="tiny plus" aria-label="1枚増やす">＋</button><button class="tiny favorite-owned ${card.favorite ? "active" : ""}" aria-label="${esc(nameOf(card))}を${card.favorite ? "お気に入りから外す" : "お気に入りに追加"}" aria-pressed="${card.favorite ? "true" : "false"}">${card.favorite ? "★" : "☆"}</button><button class="tiny delete-owned" aria-label="${esc(nameOf(card))}をコレクションから削除">削除</button></div>
    </article>`;
  }).join("") + loadMoreButton + collapseButton;
  els.collectionList.querySelectorAll(".list-item").forEach(row => {
    const card = state.collection.find(item => item.id === row.dataset.id);
    attachCollectionCardHandlers(row.querySelector(".collection-card-open"), card);
    row.querySelector(".move-owned-up").addEventListener("click", () => moveOwnedCard(card.id, -1, visibleIds));
    row.querySelector(".move-owned-down").addEventListener("click", () => moveOwnedCard(card.id, 1, visibleIds));
    row.querySelector(".plus").addEventListener("click", () => changeOwned(card, 1));
    row.querySelector(".minus").addEventListener("click", () => changeOwned(card, -1));
    row.querySelector(".favorite-owned").addEventListener("click", () => toggleFavorite(card));
    row.querySelector(".delete-owned").addEventListener("click", () => deleteOwned(card));
  });
  attachCollectionLoadMoreHandler();
}

// Opens an expansion heading's set in セット別, as the set catalog does.
function openCollectionExpansionInSets(code) {
  if (!code) return;
  document.querySelector('[data-collection-mode="sets"]').click();
  $("#setFilterPanel").open = false;
  for (const id of ["setCardQuery", "setOwnershipFilter", "setCardColor", "setCardMana", "setCardType", "setCardRarity"]) $("#" + id).value = "";
  window.scrollTo({ top: 0 });
  openSetCollection(code);
}
els.collectionList.addEventListener("click", event => {
  const heading = event.target.closest("[data-open-set]");
  if (heading) openCollectionExpansionInSets(heading.dataset.openSet);
});

function collectionViewGrouping(mode) {
  return String(mode).endsWith("-set-oldest") ? "set-oldest" : String(mode).endsWith("-set") ? "set" : "";
}

function collectionPageSize() { return state.collectionPageSize === "all" ? Infinity : Number(state.collectionPageSize) || 50; }

function resetCollectionRenderLimit() {
  state.collectionRenderLimit = collectionPageSize();
}

function attachCollectionLoadMoreHandler() {
  els.collectionList.querySelector("[data-collection-load-more]")?.addEventListener("click", () => {
    state.collectionRenderLimit = Number(state.collectionRenderLimit || collectionPageSize()) + collectionPageSize();
    renderCollection();
  });
  els.collectionList.querySelector("[data-collection-collapse]")?.addEventListener("click", () => {
    resetCollectionRenderLimit();
    renderCollection();
  });
}

function ownedCardToApiCard(card) {
  return {
    id: card.scryfallId,
    oracle_id: card.oracleId || "",
    name: card.name,
    printed_name: card.printedName,
    set: String(card.set || "").toLowerCase(),
    set_name: card.setName,
    collector_number: card.collectorNumber,
    type_line: card.typeLine,
    printed_type_line: card.printedTypeLine,
    mana_cost: card.manaCost,
    cmc: card.manaValue,
    colors: card.colors || [],
    color_identity: card.colorIdentity || [],
    finishes: card.finishes || [],
    foil: card.foil === true,
    nonfoil: card.nonfoil === true,
    prices: { usd: card.priceUsd || null, usd_foil: card.priceUsdFoil || null, usd_etched: card.priceUsdEtched || null },
    image_uris: { normal: card.image },
    lang: card.language,
  };
}

function applyCardMetadata(ownedCard, apiCard) {
  // Scryfall is ahead of CardTrader in the price order, so its dollar prices always replace CardTrader's in these fields.
  if (apiCard.legalities) ownedCard.legalities = { ...apiCard.legalities };
  ownedCard.illustrationId = cardIllustrationKey(apiCard);
  ownedCard.illustrationMetadataVersion = 1;
  ownedCard.oracleId = apiCard.oracle_id || ownedCard.oracleId || "";
  ownedCard.typeLine = apiCard.type_line || ownedCard.typeLine || "";
  ownedCard.printedTypeLine = apiCard.printed_type_line || ownedCard.printedTypeLine || "";
  ownedCard.manaCost = apiCard.mana_cost || apiCard.card_faces?.map(face => face.mana_cost).filter(Boolean).join(" // ") || "";
  ownedCard.manaValue = Number(apiCard.cmc || 0);
  ownedCard.colors = cardColorsFromApi(apiCard);
  ownedCard.colorIdentity = apiCard.color_identity || [];
  ownedCard.finishes = Array.isArray(apiCard.finishes) ? apiCard.finishes : ownedCard.finishes || [];
  ownedCard.foil = apiCard.foil === true;
  ownedCard.nonfoil = apiCard.nonfoil === true;
  // A Japanese printing has no dollar price on Scryfall: keep the English printing's price filled in earlier.
  if (state.useScryfallPrices && (apiCard.prices?.usd || !ownedCard.priceUsdFromEnglish)) {
    ownedCard.priceUsd = apiCard.prices?.usd || null;
    ownedCard.priceUsdSource = apiCard.prices?.usd ? "scryfall" : "";
    ownedCard.priceUsdFromEnglish = false;
  }
  // A Japanese printing has no dollar price on Scryfall: keep the English printing's price filled in earlier.
  if (state.useScryfallPrices && (apiCard.prices?.usd_foil || !ownedCard.priceUsdFoilFromEnglish)) {
    ownedCard.priceUsdFoil = apiCard.prices?.usd_foil || null;
    ownedCard.priceUsdFoilSource = apiCard.prices?.usd_foil ? "scryfall" : "";
    ownedCard.priceUsdFoilFromEnglish = false;
  }
  // A Japanese printing has no dollar price on Scryfall: keep the English printing's price filled in earlier.
  if (state.useScryfallPrices && (apiCard.prices?.usd_etched || !ownedCard.priceUsdEtchedFromEnglish)) {
    ownedCard.priceUsdEtched = apiCard.prices?.usd_etched || null;
    ownedCard.priceUsdEtchedSource = apiCard.prices?.usd_etched ? "scryfall" : "";
    ownedCard.priceUsdEtchedFromEnglish = false;
  }
  ownedCard.priceUpdatedAt = Date.now();
  ownedCard.metadataVersion = 1;
}

// Scryfall has dollar prices for English printings only. Fetch the English printing of each Japanese card
// 75 at a time by set and number (that lookup returns the English printing) and save after each batch,
// so the prices survive even if the app is closed partway through.
async function hydrateEnglishPriceFallbacks() {
  if (!navigator.onLine || !state.useScryfallPrices) return;
  const printingKey = card => `${String(card.set).toLowerCase()}:${String(card.collectorNumber).toLowerCase()}`;
  const candidates = state.collection.filter(card =>
    card.language && card.language !== "en" && card.set && card.collectorNumber &&
    (!card.englishPriceUpdatedAt || Date.now() - card.englishPriceUpdatedAt > DAY_MS));
  const printings = [...new Map(candidates.map(card => [printingKey(card), card])).values()];
  let changed = false;
  for (let index = 0; index < printings.length; index += 75) {
    if (!state.useScryfallPrices) break;
    const batch = printings.slice(index, index + 75);
    try {
      if (index) await new Promise(resolve => setTimeout(resolve, 100));
      const response = await fetchScryfallCollection(batch.map(card => ({ set: String(card.set).toLowerCase(), collector_number: String(card.collectorNumber) })));
      if (!response.ok) continue;
      const english = new Map(((await response.json()).data || []).map(card => [`${card.set}:${String(card.collector_number).toLowerCase()}`, card]));
      const keys = new Set(batch.map(printingKey));
      state.collection.filter(card => card.language && card.language !== "en" && keys.has(printingKey(card))).forEach(card => {
        card.englishPriceUpdatedAt = Date.now();
        const englishCard = english.get(printingKey(card));
        if (!englishCard) return;
        // Fill (or refresh) only fields the non-English printing itself has no price for. An old CardTrader dollar price
        // in these fields is replaced, as Scryfall comes first in the price order (CardTrader's own is in the price cache).
        for (const [field, fromEnglish, source, price] of [["priceUsd", "priceUsdFromEnglish", "priceUsdSource", "usd"], ["priceUsdFoil", "priceUsdFoilFromEnglish", "priceUsdFoilSource", "usd_foil"], ["priceUsdEtched", "priceUsdEtchedFromEnglish", "priceUsdEtchedSource", "usd_etched"]]) {
          if (!englishCard.prices?.[price] || (card[field] && card[source] !== "cardtrader" && !card[fromEnglish])) continue;
          card[field] = englishCard.prices[price]; card[source] = "scryfall"; card[fromEnglish] = true;
        }
      });
      changed = true;
      await persist(["collection"]);
    } catch { /* 次回オンライン時に再試行 */ }
  }
  if (changed) renderCollection();
}

// Startup and every return online call this; a run already in progress is shared instead of starting another.
let collectionMetadataRun = null;
function hydrateCollectionMetadata() {
  if (!collectionMetadataRun) collectionMetadataRun = runCollectionMetadata().finally(() => { collectionMetadataRun = null; });
  return collectionMetadataRun;
}
async function fetchScryfallCollection(identifiers) {
  const request = () => fetch("https://api.scryfall.com/cards/collection", {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ identifiers }),
  });
  let response = await request();
  // Scryfall answers 429 when called too fast: wait as it asks, then try once more.
  if (response.status === 429) {
    const wait = Math.min(10, Number(response.headers.get("Retry-After")) || 1);
    await new Promise(resolve => setTimeout(resolve, wait * 1000));
    response = await request();
  }
  return response;
}
async function runCollectionMetadata() {
  if (!navigator.onLine) return;
  const pendingIds = [...new Set(state.collection
    .filter(card => (!card.illustrationMetadataVersion || !card.legalities || !card.metadataVersion || !card.priceUpdatedAt || Date.now() - card.priceUpdatedAt > DAY_MS) && card.scryfallId && !card.scryfallId.startsWith("sample-"))
    .map(card => card.scryfallId))];
  let changed = false;
  for (let index = 0; index < pendingIds.length; index += 75) {
    const identifiers = pendingIds.slice(index, index + 75).map(id => ({ id }));
    try {
      if (index) await new Promise(resolve => setTimeout(resolve, 100));
      const response = await fetchScryfallCollection(identifiers);
      if (!response.ok) continue;
      const data = await response.json();
      // Rebuild after each awaited request so edits made while fetching are respected.
      const ownedByScryfallId = new Map();
      for (const card of state.collection) {
        if (!ownedByScryfallId.has(card.scryfallId)) ownedByScryfallId.set(card.scryfallId, []);
        ownedByScryfallId.get(card.scryfallId).push(card);
      }
      for (const apiCard of data.data) {
        (ownedByScryfallId.get(apiCard.id) || []).forEach(card => applyCardMetadata(card, apiCard));
        changed = true;
      }
    } catch { /* 次回オンライン時に再試行 */ }
  }
  if (changed) { await persist(["collection"]); renderCollection(); }
  await hydrateEnglishPriceFallbacks();
  scheduleAutomaticPriceRefresh();
}

// The weekly background refresh starts a little after startup so it does not compete with the first screens,
// and renews only the source shown first (Wisdom Guild, then CardTrader where no Japanese price exists).
let automaticPriceRefreshTimer = null, automaticPriceRefreshRunning = false;
function scheduleAutomaticPriceRefresh() {
  if (automaticPriceRefreshTimer || automaticPriceRefreshRunning) return;
  automaticPriceRefreshTimer = setTimeout(async () => {
    automaticPriceRefreshTimer = null;
    if (!navigator.onLine) return;
    automaticPriceRefreshRunning = true;
    try {
      if (priceSourceOrder().includes("wisdom-guild")) await hydrateWisdomGuildPrices({ automatic: true, quiet: true, mode: "自動" });
      await hydrateCardTraderPrices();
    } catch { /* 次回の起動時に再試行 */ }
    finally { automaticPriceRefreshRunning = false; }
  }, PRICE_AUTO_REFRESH_DELAY_MS);
}

let cardTraderPriceQueue = Promise.resolve();
let cardTraderAutomaticRefresh = null;
function hydrateCardTraderPrices(options = {}) {
  const automatic = !options.force && !options.cards;
  if (automatic && cardTraderAutomaticRefresh) return cardTraderAutomaticRefresh;
  // Serialize manual requests too, preserving their individual options/results.
  const task = cardTraderPriceQueue.then(async () => {
    cardTraderMarketplaceCache.clear();
    try { await runCardTraderPrices(options); }
    finally { cardTraderMarketplaceCache.clear(); }
  });
  cardTraderPriceQueue = task.catch(() => {});
  if (automatic) {
    cardTraderAutomaticRefresh = task;
    const reset = () => { if (cardTraderAutomaticRefresh === task) cardTraderAutomaticRefresh = null; };
    task.then(reset, reset);
  }
  return task;
}

async function runCardTraderPrices(options = {}) {
  if (!navigator.onLine || !cardTraderToken()) { updateCardTraderSettingsUi(); return; }
  if (!state.fx?.usdJpy || !state.fx?.rates?.EUR) await refreshExchangeRate();
  const force = options.force === true;
  const automatic = !force && !Array.isArray(options.cards);
  // The background refresh updates CardTrader only where it is the price on screen (no higher-priority price),
  // and only once a week; manual and single-card refreshes keep the daily threshold.
  const order = priceSourceOrder(), higherSources = order.slice(0, Math.max(0, order.indexOf("cardtrader")));
  if (automatic && !order.includes("cardtrader")) { updateCardTraderSettingsUi(); return; }
  const staleAfter = automatic ? PRICE_AUTO_REFRESH_MS : DAY_MS;
  const sourceCards = Array.isArray(options.cards) ? options.cards : state.collection;
  const candidates = sourceCards.filter(card => (
    card.scryfallId &&
    !card.scryfallId.startsWith("sample-") &&
    cardTraderLanguageForCard(card) &&
    cardTraderFoilForCard(card) !== null &&
    !(automatic && higherSources.some(source => priceCacheJpyValue(card, source) != null)) &&
    (force || !cardTraderPriceUpdatedAtForCard(card) || Date.now() - cardTraderPriceUpdatedAtForCard(card) > staleAfter)
  ));
  if (automatic && !candidates.length) { updateCardTraderSettingsUi(); return; }
  const stats = {
    mode: options.mode || (options.cards ? "指定カード" : "全量"),
    startedAt: Date.now(),
    finishedAt: 0,
    candidates: candidates.length,
    priced: 0,
    noBlueprint: 0,
    noProduct: 0,
    failedGroups: 0,
    pricedExamples: [],
    noBlueprintExamples: [],
    noProductExamples: [],
    errorExamples: [],
  };
  const groups = new Map();
  candidates.forEach(card => {
    const lookupCard = cardTraderLookupCard(card);
    const key = String(lookupCard.set || "").toLowerCase();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ card, lookupCard });
  });
  stats.groupsTotal = groups.size;
  stats.groupsDone = 0;
  stats.inProgress = true;
  state.cardTrader.lastError = "";
  state.cardTrader.lastStats = stats;
  await persist(["collection", "priceCache", "cardTrader"]);
  updateCardTraderSettingsUi();
  let changed = false;
  for (const groupItems of groups.values()) {
    try {
      const sample = groupItems[0].lookupCard;
      const setCode = String(sample.set || "").toLowerCase();
      const blueprints = await cardTraderBlueprintsForSet(setCode, sample.setName);
      const marketplace = await cardTraderMarketplaceForSet(setCode, cardTraderLanguageForCard(sample), cardTraderFoilForCard(sample), sample.setName);
      for (const item of groupItems) {
        const { card, lookupCard } = item;
        const blueprintId = await cardTraderBlueprintIdForCard(lookupCard, blueprints);
        const chosen = blueprintId ? chooseCardTraderProduct(marketplace[String(blueprintId)] || [], lookupCard) : null;
        card.cardTraderPriceUpdatedAt = Date.now();
        if (chosen) {
          applyCardTraderPrice(card, chosen, chosen.product);
          stats.priced += 1;
          if (stats.pricedExamples.length < 8) stats.pricedExamples.push(`${nameOf(card)} ${(card.set || "").toUpperCase()} #${card.collectorNumber || ""} ${normalizeCardCondition(card.condition)} ${priceCacheFinish(card)} ${formatYen(chosen.jpy)}`);
        } else if (blueprintId) {
          clearCardTraderPriceFields(card);
          stats.noProduct += 1;
          if (stats.noProductExamples.length < 8) stats.noProductExamples.push(`${nameOf(card)} ${(card.set || "").toUpperCase()} #${card.collectorNumber || ""}`);
        } else {
          clearCardTraderPriceFields(card);
          stats.noBlueprint += 1;
          if (stats.noBlueprintExamples.length < 8) stats.noBlueprintExamples.push(`${nameOf(card)} ${(card.set || "").toUpperCase()} #${card.collectorNumber || ""}`);
        }
        changed = true;
      }
    } catch (error) {
      stats.failedGroups += 1;
      state.cardTrader.lastError = error?.message || "一部取得に失敗しました";
      const failedCard = groupItems[0]?.lookupCard || groupItems[0]?.card;
      if (stats.errorExamples.length < 8) stats.errorExamples.push(`${failedCard?.setName || failedCard?.set || "不明なセット"}：${state.cardTrader.lastError}`);
    } finally {
      // Prices are stored separately; raw listings are no longer needed.
      cardTraderMarketplaceCache.clear();
      stats.groupsDone += 1;
      state.cardTrader.lastStats = { ...stats };
      await persist(["collection", "priceCache", "cardTrader"]);
      updateCardTraderSettingsUi();
    }
  }
  stats.inProgress = false;
  stats.finishedAt = Date.now();
  state.cardTrader.lastStats = { ...stats };
  if (changed) state.cardTrader.priceUpdatedAt = Date.now();
  if (options.silentToast !== true) {
    if (stats.failedGroups) showToast(`CardTrader価格取得：${stats.priced}件更新、一部失敗${stats.failedGroups}件`, { sticky: true });
    else showToast(`CardTrader価格取得：${stats.priced}件更新`, { sticky: true });
  }
  if (changed || state.cardTrader.lastError || candidates.length === 0) { await persist(["collection", "priceCache", "cardTrader"]); renderCollection(); }
  updateCardTraderSettingsUi();
}

// options.automatic: the weekly background refresh — oldest prices first, a limited batch per session.
// options.quiet: keep the settings screen's "last result" for manual runs (background and card-open refreshes).
async function hydrateWisdomGuildPrices(options = {}) {
  if (!navigator.onLine) { updateWisdomGuildSettingsUi(); return; }
  const force = options.force === true;
  const record = options.quiet ? {} : state.wisdomGuild;
  const sourceCards = Array.isArray(options.cards) ? options.cards : state.collection;
  let candidates = sourceCards.filter(card =>
    wisdomGuildLanguageForCard(card) &&
    priceCacheFinish(card) !== "etched" &&
    (force || wisdomGuildNoListingOutdated(card, priceCacheEntryForCard(card, "wisdom-guild")) || (options.automatic
      ? Date.now() - priceCacheUpdatedAtForCard(card, "wisdom-guild") > PRICE_AUTO_REFRESH_MS
      : priceCacheEntryNeedsRefresh(priceCacheEntryForCard(card, "wisdom-guild"), "wisdom-guild")))
  );
  // A "no listing" found under an old set code goes first, ahead of prices that are only out of date.
  const outdatedCode = card => wisdomGuildNoListingOutdated(card, priceCacheEntryForCard(card, "wisdom-guild")) ? 0 : 1;
  if (options.automatic) candidates = candidates
    .sort((a, b) => outdatedCode(a) - outdatedCode(b) || priceCacheUpdatedAtForCard(a, "wisdom-guild") - priceCacheUpdatedAtForCard(b, "wisdom-guild"))
    .slice(0, WISDOM_GUILD_AUTO_BATCH);
  if (options.automatic && !candidates.length) return;
  let consecutiveFailures = 0;
  const stats = {
    mode: options.mode || "全量",
    startedAt: Date.now(),
    inProgress: true,
    candidates: candidates.length,
    done: 0,
    priced: 0,
    noProduct: 0,
    failed: 0,
    pricedExamples: [],
    noProductExamples: [],
    errorExamples: [],
  };
  record.lastError = "";
  record.lastStats = stats;
  if (!options.quiet) await persist(["priceCache", "wisdomGuild"]);
  updateWisdomGuildSettingsUi();
  let changed = false;
  for (const card of candidates) {
    try {
      const result = await fetchWisdomGuildPriceForCard(card);
      if (result) {
        applyWisdomGuildPrice(card, result, result.url);
        stats.priced += 1;
        const stockText = result.selection === "in-stock-low" ? `在庫${result.stock}枚` : "在庫なし最高値";
        if (stats.pricedExamples.length < 8) stats.pricedExamples.push(`${nameOf(card)} ${(card.set || "").toUpperCase()} #${card.collectorNumber || ""} ${normalizeCardCondition(card.condition)} ${priceCacheFinish(card)} ${formatYen(result.price)}（${stockText}）`);
      } else {
        // Remember "no listing" with its date (no price), so the weekly refresh does not ask again every session.
        setPriceCacheEntry(card, "wisdom-guild", { source: "wisdom-guild", cacheVersion: WISDOM_GUILD_PRICE_CACHE_VERSION, noListing: true, wgSet: wisdomGuildSetForCard(card), valueJpy: null, updatedAt: Date.now() });
        stats.noProduct += 1;
        if (stats.noProductExamples.length < 8) stats.noProductExamples.push(`${nameOf(card)} ${(card.set || "").toUpperCase()} #${card.collectorNumber || ""} ${wisdomGuildLanguageForCard(card)} ${wisdomGuildConditionForCard(card)}`);
      }
      changed = true;
      consecutiveFailures = 0;
    } catch (error) {
      stats.failed += 1;
      consecutiveFailures += 1;
      record.lastError = error?.message || "一部取得に失敗しました";
      if (stats.errorExamples.length < 8) stats.errorExamples.push(`${nameOf(card)} ${(card.set || "").toUpperCase()} ${wisdomGuildLanguageForCard(card)} ${wisdomGuildConditionForCard(card)}：${record.lastError}`);
    } finally {
      stats.done += 1;
      record.lastStats = { ...stats };
      options.onProgress?.(stats);
      // Save every 10 cards instead of after each one: the whole price cache is rewritten on every save.
      if (stats.done % 10 === 0) await persist(["priceCache", "wisdomGuild"]);
      updateWisdomGuildSettingsUi();
    }
    // The relay services are failing (rate limit or outage): stop the background run and try another day.
    if (options.automatic && consecutiveFailures >= 3) break;
    if (candidates.length > 1) await new Promise(resolve => setTimeout(resolve, 350));
  }
  stats.inProgress = false;
  stats.finishedAt = Date.now();
  record.lastStats = { ...stats };
  if (changed) state.wisdomGuild.priceUpdatedAt = Date.now();
  if (options.silentToast !== true && !options.quiet) {
    if (stats.failed) showToast(`Wisdom Guild価格取得：${stats.priced}/${stats.candidates}件更新、一部失敗${stats.failed}件`, { sticky: true });
    else showToast(`Wisdom Guild価格取得：${stats.priced}/${stats.candidates}件更新、出品なし${stats.noProduct}件`, { sticky: true });
  }
  if (changed || record.lastError || candidates.length === 0) { await persist(["priceCache", "wisdomGuild"]); renderCollection(); }
  updateWisdomGuildSettingsUi();
}

function refreshWisdomGuildPrices() {
  deletePriceCacheBySource("wisdom-guild");
  state.wisdomGuild.lastError = "";
  state.wisdomGuild.lastStats = null;
  persist();
  updateWisdomGuildSettingsUi();
  showToast("Wisdom Guild価格を取得しています", { sticky: true });
  hydrateWisdomGuildPrices({ force: true, mode: "全量" });
}

async function refreshExchangeRate() {
  if (!navigator.onLine || (state.fx.usdJpy && state.fx.rates?.EUR && Date.now() - state.fx.updatedAt < DAY_MS)) return;
  const endpoints = [
    "https://api.frankfurter.dev/v1/latest?base=USD&symbols=JPY,EUR,GBP,CAD,AUD,CHF",
    "https://open.er-api.com/v6/latest/USD",
  ];
  for (const url of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) continue;
      const data = await response.json();
      const rate = Number(data.rates?.JPY || data.conversion_rates?.JPY || 0);
      if (!rate) continue;
      state.fx = { usdJpy: rate, rates: { ...(data.rates || data.conversion_rates || {}), USD: 1 }, updatedAt: Date.now(), source: "auto" };
      await persist(["fx"]); renderCollection();
      return;
    } catch { /* 次の取得先を試す */ }
    finally { clearTimeout(timer); }
  }
  if (!state.fx.usdJpy) state.fx = { usdJpy: 150, rates: { USD: 1, JPY: 150 }, updatedAt: Date.now(), source: "fallback" };
  await persist(["fx"]); renderCollection();
}

function saveExchangeRate() {
  const rate = Number(els.usdJpyRate.value || 0);
  if (!rate || rate <= 0) { showToast("正しい換算レートを入力してください"); return; }
  state.fx = { ...state.fx, usdJpy: rate, rates: { ...(state.fx.rates || {}), USD: 1, JPY: rate }, updatedAt: Date.now(), source: "manual" };
  persist(["fx"]); renderCollection();
  showToast("円換算レートを保存しました");
}

function saveCardTraderToken() {
  const typed = String(els.cardTraderToken?.value || "").trim();
  if (!typed || typed === "********") { showToast("CardTrader APIトークンを入力してください"); return; }
  state.cardTrader.token = typed;
  state.cardTrader.lastError = "";
  state.cardTrader.lastStats = null;
  state.collection.forEach(card => { card.cardTraderPriceUpdatedAt = 0; });
  cardTraderMarketplaceCache = new Map();
  state.cardTrader.blueprintsBySet = {};
  state.cardTrader.blueprintsUpdatedAt = {};
  persist();
  if (els.cardTraderToken) els.cardTraderToken.value = "********";
  updateCardTraderSettingsUi();
  showToast("CardTrader APIトークンを保存しました");
  hydrateCardTraderPrices({ force: true, mode: "全量" });
}

function saveCardTraderPriceLanguageMode() {
  const mode = String(els.cardTraderPriceLanguageMode?.value || "english-reference");
  state.cardTrader.priceLanguageMode = ["english-reference", "prefer-card-language", "strict-card-language"].includes(mode) ? mode : "english-reference";
  deletePriceCacheBySource("cardtrader");
  state.collection.forEach(card => {
    clearCardTraderPriceFields(card);
    card.cardTraderPriceUpdatedAt = 0;
  });
  cardTraderMarketplaceCache = new Map();
  state.cardTrader.lastError = "";
  state.cardTrader.lastStats = null;
  persist();
  updateCardTraderSettingsUi();
  renderCollection();
  showToast("CardTrader価格の言語設定を保存しました。価格を再取得してください", { sticky: true });
}

function refreshCardTraderPrices() {
  if (!cardTraderToken()) { showToast("CardTrader APIトークンを保存してください"); return; }
  state.collection.forEach(card => { card.cardTraderPriceUpdatedAt = 0; });
  state.cardTrader.lastError = "";
  state.cardTrader.lastStats = null;
  cardTraderMarketplaceCache = new Map();
  state.cardTrader.blueprintsBySet = {};
  state.cardTrader.blueprintsUpdatedAt = {};
  persist();
  updateCardTraderSettingsUi();
  showToast("CardTrader価格を取得しています", { sticky: true });
  hydrateCardTraderPrices({ force: true, mode: "全量" });
}

function clearCardTraderToken() {
  state.cardTrader = { token: "", expansionMap: null, expansionMapUpdatedAt: 0, blueprintsBySet: {}, blueprintsUpdatedAt: {}, priceUpdatedAt: 0, lastError: "", lastStats: null, priceLanguageMode: cardTraderPriceLanguageMode() };
  deletePriceCacheBySource("cardtrader");
  state.collection.forEach(card => {
    clearCardTraderPriceFields(card);
    card.cardTraderPriceUpdatedAt = 0;
    card.priceUpdatedAt = 0;
  });
  cardTraderMarketplaceCache = new Map();
  persist();
  if (els.cardTraderToken) els.cardTraderToken.value = "";
  updateCardTraderSettingsUi();
  renderCollection();
  hydrateCollectionMetadata();
  showToast("CardTrader設定を削除しました");
}

async function openOwnedCard(ownedCard) {
  let card = ownedCardToApiCard(ownedCard);
  if (navigator.onLine && ownedCard.scryfallId && !ownedCard.scryfallId.startsWith("sample-")) {
    try {
      const response = await fetch(`https://api.scryfall.com/cards/${encodeURIComponent(ownedCard.scryfallId)}`, { headers: { Accept: "application/json" } });
      if (response.ok) {
        card = await response.json();
        state.collection.filter(item => item.scryfallId === ownedCard.scryfallId).forEach(item => applyCardMetadata(item, card));
        persist();
      }
    } catch {
      showToast("オフライン情報で開きます");
    }
  }
  if (ownedCard.language === "ja" && card.lang !== "ja") {
    const reviewed = (await reviewedJapanesePrintsFor(card)).find(item => reviewedPrintMatches(item, card));
    if (reviewed) card = withReviewedJpImage(applyJpIndexToCards([{ ...reviewedJpVariantForCard(card, reviewed), _preferJpDisplay: true }])[0]);
    else if (stampedBasePrint(card)) card = await stampedJpVariantFor(card).catch(() => null) || card;
    else card = indexedJapaneseVariant(card) || card;
  }
  openCardDialog(card, "collection", ownedCard.id);
}

function changeOwned(card, delta) {
  if (card.quantity + delta <= 0) {
    deleteOwned(card);
    return;
  } else card.quantity += delta;
  persist(); renderCollection();
}

function deleteOwned(card) {
  if (!confirm(`${nameOf(card)}をコレクションから削除しますか？\nこの収録版の所持データがすべて削除されます。`)) return;
  state.collection = state.collection.filter(item => item.id !== card.id);
  persist(); renderCollection(); renderDecks();
  showToast("コレクションから削除しました");
}

function toggleFavorite(card) {
  card.favorite = !card.favorite;
  persist(); renderCollection();
  showToast(card.favorite ? "お気に入りに追加しました" : "お気に入りから外しました");
}

function toggleSelectedFavorite() {
  const card = selectedOwnedCard();
  if (!card) return;
  card.favorite = !card.favorite;
  persist(); renderCollection(); updateCardOwnedActions();
  showToast(card.favorite ? "お気に入りに追加しました" : "お気に入りから外しました");
}

function deleteSelectedOwned() {
  const card = selectedOwnedCard();
  if (!card) return;
  deleteOwned(card);
  els.cardDialog.close();
}

function saveSelectedManualPrice() {
  const card = selectedOwnedCard();
  if (!card) return;
  const rawPrice = String(els.manualPriceInput?.value || "").trim();
  const price = rawPrice ? Number(rawPrice.replace(/[^\d.]/g, "")) : NaN;
  if (!Number.isFinite(price) || price < 0) {
    showInlineStatus(els.cardActionStatus, "手動価格は0円以上の数値で入力してください", { sticky: true });
    return;
  }
  setPriceCacheEntry(card, "manual", {
    source: "manual",
    cardId: card.id || "",
    scryfallId: card.scryfallId || "",
    name: nameOf(card),
    set: card.set || "",
    setName: card.setName || "",
    collectorNumber: card.collectorNumber || "",
    language: priceCacheLanguage(card),
    condition: normalizeCardCondition(card.condition),
    finish: priceCacheFinish(card),
    valueJpy: Math.round(price),
    note: "手動入力",
    updatedAt: Date.now(),
  });
  persist();
  renderCollection();
  updateCardOwnedActions();
  showInlineStatus(els.cardActionStatus, `手動価格を保存しました：${cardPriceLabel(card)}`, { sticky: true });
}

function renderCollectionGain() {
  const element = els.collectionGain;
  if (!element) return;
  const totals = purchaseTotals(state.collection, yenValueOf);
  element.hidden = !totals.quantity;
  if (!totals.quantity) { element.textContent = ""; return; }
  const skipped = totals.quantity - totals.comparedQuantity;
  element.textContent = totals.comparedQuantity
    ? `購入額 ${formatYen(totals.comparedPaid)} → 損益 ${formatSignedYen(totals.gain)}（${totals.comparedQuantity}枚分${skipped ? `・価格なし${skipped}枚は除く` : ""}）`
    : `購入額 ${formatYen(totals.paid)}（${totals.quantity}枚分・現在の価格なし）`;
}

function renderCardPurchaseSummary(card) {
  const element = els.cardPurchaseSummary;
  if (!element) return;
  const price = purchasePriceOf(card);
  element.hidden = price == null;
  if (price == null) { element.textContent = ""; return; }
  const quantity = Number(card.quantity || 0), value = yenValueOf(card);
  element.textContent = `購入額 ${formatYen(price * quantity)}（${quantity}枚）${value == null ? " / 現在の価格がないため損益は出せません" : ` / 現在 ${formatYen(value)} / 損益 ${formatSignedYen(value - price * quantity)}`}`;
}

function saveSelectedPurchasePrice() {
  const card = selectedOwnedCard();
  if (!card) return;
  const raw = String(els.purchasePriceInput?.value || "").trim();
  const price = raw ? Number(raw) : NaN;
  if (!Number.isFinite(price) || price < 0) {
    showInlineStatus(els.cardActionStatus, "購入価格は0円以上の数値で入力してください", { sticky: true });
    return;
  }
  card.purchasePriceYen = Math.round(price);
  persist(["collection"]);
  renderCollection();
  els.purchasePriceInput.value = card.purchasePriceYen;
  updateCardOwnedActions();
  showInlineStatus(els.cardActionStatus, `購入価格を保存しました：${formatYen(card.purchasePriceYen)} / 枚`, { sticky: true });
}

function clearSelectedPurchasePrice() {
  const card = selectedOwnedCard();
  if (!card) return;
  delete card.purchasePriceYen;
  persist(["collection"]);
  renderCollection();
  els.purchasePriceInput.value = "";
  updateCardOwnedActions();
  showInlineStatus(els.cardActionStatus, "購入価格を削除しました。", { sticky: true });
}

function clearSelectedManualPrice() {
  const card = selectedOwnedCard();
  if (!card) return;
  deletePriceCacheEntry(card, "manual");
  if (els.manualPriceInput) els.manualPriceInput.value = "";
  persist();
  renderCollection();
  updateCardOwnedActions();
  showInlineStatus(els.cardActionStatus, "手動価格を削除しました。設定中の取得元に戻します。", { sticky: true });
}

// Opening an owned card renews its Japanese market price (Wisdom Guild) when it is more than a day old.
// A card already tried in this session is not asked again, so cards with no listing do not repeat the request.
const openedCardPriceTried = new Set();
async function refreshOpenedCardPrice(card) {
  if (!card || !navigator.onLine || !priceSourceOrder().includes("wisdom-guild") || !wisdomGuildLanguageForCard(card) || priceCacheFinish(card) === "etched") return;
  if (priceSourceOrder()[0] === "manual" && priceCacheJpyValue(card, "manual") != null) return;
  if (Date.now() - priceCacheUpdatedAtForCard(card, "wisdom-guild") < PRICE_OPEN_REFRESH_MS && !wisdomGuildNoListingOutdated(card, priceCacheEntryForCard(card, "wisdom-guild"))) return;
  const key = `${card.id}|${card.condition || ""}|${card.finish || ""}`;
  if (openedCardPriceTried.has(key)) return;
  openedCardPriceTried.add(key);
  await hydrateWisdomGuildPrices({ force: true, quiet: true, cards: [card], mode: "個別カード" });
  if (els.cardDialog.open && selectedOwnedCard() === card) updateCardOwnedActions();
}

async function refreshSelectedCardTraderPrice() {
  const card = selectedOwnedCard();
  if (!card) return;
  if (els.refreshCardPriceButton) els.refreshCardPriceButton.disabled = true;
  const sources = priceSourceOrder().filter(source => source !== "manual");
  if (!sources.length) {
    showInlineStatus(els.cardActionStatus, "手動価格のみを使用する設定です。手動価格欄から入力してください。", { sticky: true });
    updateCardOwnedActions();
    return;
  }
  let lastMessage = "";
  for (const source of sources) {
    if (source === "scryfall") {
      // Scryfall prices arrive with the daily card refresh; when one exists, CardTrader is not needed.
      if (priceCacheJpyValue(card, "scryfall") != null) {
        showInlineStatus(els.cardActionStatus, `Wisdom Guildに価格がないため、Scryfallの参考価格を表示しています：${collectionPriceLabel(card)}`, { sticky: true });
        updateCardOwnedActions();
        return;
      }
      continue;
    }
    if (source === "wisdom-guild") {
      deletePriceCacheEntry(card, "wisdom-guild");
      state.wisdomGuild.lastError = "";
      state.wisdomGuild.lastStats = null;
      persist();
      showInlineStatus(els.cardActionStatus, "Wisdom Guild価格を取得しています", { sticky: true });
      await hydrateWisdomGuildPrices({ force: true, cards: [card], mode: "個別カード", silentToast: true });
      const wisdomStats = state.wisdomGuild?.lastStats;
      if (wisdomStats?.priced) {
        const sourceDetail = priceSourceDetailLabel(card);
        showInlineStatus(els.cardActionStatus, `Wisdom Guild価格を更新しました：${collectionPriceLabel(card)}${sourceDetail ? `（${sourceDetail}）` : ""}`, { sticky: true });
        updateCardOwnedActions();
        return;
      }
      lastMessage = state.wisdomGuild?.lastError ? `価格取得エラー：${state.wisdomGuild.lastError}` : "Wisdom Guildに一致する出品がありませんでした";
    }
    if (source === "cardtrader") {
      if (!cardTraderToken()) {
        lastMessage = "CardTrader APIトークンが未設定です";
        continue;
      }
      card.cardTraderPriceUpdatedAt = 0;
      deletePriceCacheEntry(card, "cardtrader");
      state.cardTrader.lastError = "";
      state.cardTrader.lastStats = null;
      const setCode = String(card.set || "").toLowerCase();
      const lookupSetCode = String(cardTraderLookupCard(card).set || "").toLowerCase();
      [setCode, lookupSetCode].filter(Boolean).forEach(code => {
        delete state.cardTrader.blueprintsBySet?.[code];
        delete state.cardTrader.blueprintsUpdatedAt?.[code];
      });
      cardTraderMarketplaceCache = new Map();
      persist();
      showInlineStatus(els.cardActionStatus, "CardTrader価格を取得しています", { sticky: true });
      await hydrateCardTraderPrices({ force: true, cards: [card], mode: "個別カード", silentToast: true });
      const stats = state.cardTrader?.lastStats;
      if (state.cardTrader?.lastError) {
        lastMessage = `価格取得エラー：${state.cardTrader.lastError}`;
      } else if (stats?.priced) {
        showInlineStatus(els.cardActionStatus, `CardTrader価格を更新しました：${collectionPriceLabel(card)}`, { sticky: true });
        updateCardOwnedActions();
        return;
      } else {
        lastMessage = stats?.noBlueprint ? "CardTraderのカード版と紐付けできませんでした" : stats?.noProduct ? "CardTraderに一致する出品がありませんでした" : "価格を取得できませんでした";
      }
    }
  }
  showInlineStatus(els.cardActionStatus, lastMessage || "価格を取得できませんでした", { sticky: true });
  updateCardOwnedActions();
}

function deckFormats() {
  const fromDecks = state.decks.map(deck => deck.format).filter(Boolean);
  const fromEditor = els.deckFormat ? [...els.deckFormat.options].map(option => option.value || option.textContent).filter(Boolean) : [];
  return [...new Set([...fromEditor, ...fromDecks])];
}

function renderDeckFormatFilter() {
  if (!els.deckFormatFilter) return;
  const current = state.deckFormatFilter || "";
  els.deckFormatFilter.innerHTML = `<option value="">すべて</option>${deckFormats().map(format => `<option value="${esc(format)}">${esc(format)}</option>`).join("")}`;
  els.deckFormatFilter.value = deckFormats().includes(current) ? current : "";
  state.deckFormatFilter = els.deckFormatFilter.value;
  appStorage.setItem(KEYS.deckFormatFilter, state.deckFormatFilter);
}

function endDeckListPress() {
  if (deckListPressState?.timer) window.clearTimeout(deckListPressState.timer);
  deckListPressState = null;
}

function finishDeckListReorderMode() {
  deckListReorderMode = false;
  deckListReorderSelection = null;
  document.body.classList.remove("deck-list-reordering");
}

function reorderDeck(deckId, targetId) {
  const fromIndex = state.decks.findIndex(deck => deck.id === deckId);
  let targetIndex = state.decks.findIndex(deck => deck.id === targetId);
  if (fromIndex < 0 || targetIndex < 0 || fromIndex === targetIndex) return false;
  const [movingDeck] = state.decks.splice(fromIndex, 1);
  state.decks.splice(targetIndex, 0, movingDeck);
  persist();
  return true;
}

function handleDeckListReorderClick(button) {
  const targetId = button.dataset.id;
  if (!deckListReorderSelection || targetId === deckListReorderSelection) {
    finishDeckListReorderMode();
    renderDecks();
    showToast("並び替えを解除しました");
    return;
  }
  const moved = reorderDeck(deckListReorderSelection, targetId);
  finishDeckListReorderMode();
  renderDecks();
  showToast(moved ? "デッキの並び順を変更しました" : "並び替えできませんでした");
}

function startDeckListReorderFromLongPress(button) {
  if (!deckListPressState || deckListPressState.button !== button) return;
  deckListPressState = null;
  deckListReorderMode = true;
  deckListReorderSelection = button.dataset.id;
  suppressNextDeckTileClick = true;
  document.body.classList.add("deck-list-reordering");
  button.classList.add("deck-list-reorder-selected");
  showToast("移動先のデッキを選んでください");
}

function attachDeckTileHandlers(button, deck) {
  if (!deck) return;
  button.dataset.id = deck.id;
  button.classList.toggle(
    "deck-list-reorder-selected",
    deckListReorderMode && deckListReorderSelection === deck.id,
  );
  button.addEventListener("click", () => {
    if (suppressNextDeckTileClick) {
      suppressNextDeckTileClick = false;
      if (deckListReorderMode && button.dataset.id !== deckListReorderSelection) {
        handleDeckListReorderClick(button);
      }
      return;
    }
    if (deckListReorderMode) {
      handleDeckListReorderClick(button);
      return;
    }
    openDeck(deck.id);
  });
  button.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (deckListReorderMode) return;
    endDeckListPress();
    deckListPressState = {
      button,
      startX: event.clientX,
      startY: event.clientY,
      timer: window.setTimeout(() => startDeckListReorderFromLongPress(button), 450),
    };
  });
  button.addEventListener("pointermove", event => {
    if (!deckListPressState || deckListPressState.button !== button) return;
    if (Math.hypot(
      event.clientX - deckListPressState.startX,
      event.clientY - deckListPressState.startY,
    ) > 18) {
      endDeckListPress();
    }
  });
  button.addEventListener("pointerup", endDeckListPress);
  button.addEventListener("pointercancel", endDeckListPress);
  button.addEventListener("lostpointercapture", endDeckListPress);
  button.addEventListener("contextmenu", event => event.preventDefault());
  button.addEventListener("dragstart", event => event.preventDefault());
}

function deckCoverArtUrl(image) {
  try {
    const url = new URL(image);
    if (url.hostname === "cards.scryfall.io" && /^\/(normal|large|small|png)\//.test(url.pathname)) {
      url.pathname = url.pathname.replace(/^\/(normal|large|small|png)\//, "/art_crop/").replace(/\.png$/, ".jpg");
      return url.href;
    }
  } catch {}
  return image || "";
}

// Scryfall has no scan of many older Japanese prints and serves a stand-in reading 「Localized Image Not Available」.
// A cover shows only the art, so such a print uses the art of its English record (same set and number); a print with no
// English record uses the known Japanese picture. Returns "" when the picture is fine or could not be checked.
async function deckCoverReplacement(card) {
  const language = cardLanguage(card);
  const set = card?.set, number = card?.collectorNumber || card?.collector_number;
  if (!window.MtgCardImages || !language || language === "en" || !set || !number || !imageOf(card).includes("cards.scryfall.io")) return "";
  const request = { set, number, oracleId: card.oracleId || card.oracle_id || "" };
  let japanese = null;
  if (language === "ja") {
    japanese = await window.MtgCardImages.resolve({ ...request, language: "ja" });
    if (japanese.reason === "unavailable" || (japanese.url && japanese.source === "scryfall")) return "";
  }
  const english = await window.MtgCardImages.resolve({ ...request, language: "en" });
  if (english.url && !english.fallback) return deckCoverArtUrl(english.url);
  return japanese?.url && !japanese.fallback ? japanese.url : "";
}

function isCroppedDeckCover(image) {
  return deckCoverArtUrl(image) === image && !image.includes("/art_crop/");
}

// Covers saved before v435 may still be the stand-in. They are corrected on screen only; the saved deck is not touched.
const deckCoverReplacements = new Map();
let deckCoverObserver = null;
function repairDeckCovers() {
  deckCoverObserver?.disconnect();
  deckCoverObserver = null;
  const path = value => String(value || "").split("?")[0];
  const repair = async (image, cover, card) => {
    const timer = setTimeout(() => { image.style.visibility = ""; }, 1500);
    try {
      const url = await deckCoverReplacement(card);
      deckCoverReplacements.set(cover, url);
      if (url) {
        image.addEventListener("load", () => { image.style.visibility = ""; }, { once: true });
        image.src = url;
        image.classList.toggle("deck-cover-cropped", isCroppedDeckCover(url));
        return;
      }
    } catch {}
    clearTimeout(timer);
    image.style.visibility = "";
  };
  const waiting = new Map();
  for (const image of els.deckList.querySelectorAll(".deck-cover-image")) {
    const deck = state.decks.find(item => item.id === image.closest(".deck-tile")?.dataset.id);
    const cover = deck?.coverImage;
    if (!cover || deckCoverReplacements.has(cover)) continue;
    const card = [...deck.entries.map(entry => cardForDeckEntry(entry)), ...state.collection].find(item => item && path(item.image) === path(cover));
    if (!card || ["", "en"].includes(cardLanguage(card))) continue;
    image.style.visibility = "hidden";
    waiting.set(image, () => repair(image, cover, card));
  }
  if (!waiting.size) return;
  // Only covers in view are looked up.
  deckCoverObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    deckCoverObserver?.unobserve(entry.target);
    waiting.get(entry.target)?.();
    waiting.delete(entry.target);
  }), { rootMargin: "300px" });
  waiting.forEach((_, image) => deckCoverObserver.observe(image));
}

// A 型崩れ deck has some copies lent to other decks for now. They stay in the deck's list (and its versions and
// exports) but are shown as taken out, and 使用中カード does not count them so a lent card is not counted twice.
// deck.lent maps "section\ncardId" to the number taken out; it only applies while deck.broken is on.
const DECK_LEND_SECTIONS = ["commander", "main", "side"];
function deckLentKey(section, cardId) {
  return `${section}\n${cardId}`;
}
function deckLentQuantity(deck, entry) {
  if (deck?.broken !== true || !entry || !DECK_LEND_SECTIONS.includes(entry.section)) return 0;
  const lent = Math.floor(Number(deck.lent?.[deckLentKey(entry.section, entry.cardId)] || 0));
  return Math.max(0, Math.min(lent, Number(entry.quantity || 0)));
}
function deckLentTotal(deck, entries = deck?.entries || []) {
  return entries.reduce((sum, entry) => sum + deckLentQuantity(deck, entry), 0);
}
// What 使用中カード counts for a deck: its latest version, less what is lent out.
function inUseDeckEntries(deck) {
  return deckLatestEntries(deck).map(entry => {
    const lent = deckLentQuantity(deck, entry);
    return lent ? { ...entry, quantity: Number(entry.quantity || 0) - lent } : entry;
  });
}

// A deck is in one state: 使用中 (built right now), 型崩れ (built, but some copies are lent to other decks) or neither
// (taken apart). Older data could mark both; 型崩れ wins then, since it keeps the lent counts.
function deckStatus(deck) {
  return deck?.broken === true ? "broken" : deck?.inUse === true ? "inUse" : "";
}
// 使用中カード counts the cards of 使用中 and 型崩れ decks; a 型崩れ deck's lent copies are left out.
function deckCountsAsInUse(deck) {
  return deckStatus(deck) !== "";
}
// The deck list's state boxes: with none ticked every deck shows; with some ticked a deck shows when its state is
// one of them (a deck has only one state, so both boxes show 使用中 and 型崩れ decks). The format filter applies too.
function visibleDeckList(decks, format, inUseOnly, brokenOnly = false) {
  const states = [inUseOnly && "inUse", brokenOnly && "broken"].filter(Boolean);
  return decks.filter(deck => (!format || deck.format === format) && (!states.length || states.includes(deckStatus(deck))));
}

// 使用中カード: the cards of every deck marked 使用中, read from each deck's latest version (what opening it shows),
// grouped by card name. Commander, main and side count; candidates (maybe) do not. Owned is every printing of the name.
// "print": each deck's copies are dealt out of the owned lots exactly as the deck screen's split view does
// (deckEntryDisplayParts), and rows are print + Foil + language. Owned then counts only that print, Foil and language.
function inUseCardPrintGroups(decks, collection) {
  const groups = new Map();
  const lookOf = card => ({ id: card.scryfallId || cardScryfallId(card), finish: cardFinishKind(card), language: card.language || card.lang || "" });
  for (const deck of decks.filter(deckCountsAsInUse)) {
    const entries = inUseDeckEntries(deck)
      .map(entry => ({ ...entry, section: ["commander", "main", "side", "maybe"].includes(entry.section) ? entry.section : "main" }))
      .filter(entry => entry.section !== "maybe" && Number(entry.quantity || 0) > 0 && cardForDeckEntry(entry));
    const parts = deckEntryDisplayParts(entries, "split");
    for (const entry of entries) {
      for (const part of parts.get(`${entry.section}\n${entry.cardId}`) || []) {
        if (!part.card || !(part.quantity > 0)) continue;
        const look = lookOf(part.card);
        const key = `${look.id}|${look.finish}|${look.language}`;
        if (!groups.has(key)) groups.set(key, { key, look, card: part.card, used: 0, decks: new Map() });
        const group = groups.get(key);
        group.used += part.quantity;
        if (!group.decks.has(deck.id)) group.decks.set(deck.id, { deck, counts: { commander: 0, main: 0, side: 0 } });
        group.decks.get(deck.id).counts[entry.section] += part.quantity;
      }
    }
  }
  return [...groups.values()].map(group => ({
    ...group,
    owned: collection.filter(lot => lot.scryfallId === group.look.id && cardFinishKind(lot) === group.look.finish && (lot.language || "") === group.look.language)
      .reduce((sum, lot) => sum + Math.max(0, Number(lot.quantity || 0)), 0),
    decks: [...group.decks.values()],
  })).sort((a, b) => nameOf(a.card).localeCompare(nameOf(b.card), "ja") ||
    String(a.card.set || "").localeCompare(String(b.card.set || "")) || String(a.card.collectorNumber || a.card.collector_number || "").localeCompare(String(b.card.collectorNumber || b.card.collector_number || ""), "ja", { numeric: true }) ||
    a.look.finish.localeCompare(b.look.finish) || a.look.language.localeCompare(b.look.language));
}
function inUsePrintLabel(group) {
  const card = group.card;
  const language = group.look.language ? CARD_LANGUAGE_LABELS.get(group.look.language) || "その他の言語" : "";
  return [`${String(card.set || "").toUpperCase()} #${card.collectorNumber || card.collector_number || ""}`, group.look.finish === "foil" ? "Foil" : group.look.finish === "etched" ? "Etched" : "", language].filter(Boolean).join("・");
}

function inUseCardGroups(decks, collection) {
  const groups = new Map();
  for (const deck of decks.filter(deckCountsAsInUse)) {
    for (const entry of inUseDeckEntries(deck)) {
      const section = ["commander", "main", "side", "maybe"].includes(entry.section) ? entry.section : "main";
      const quantity = Number(entry.quantity || 0);
      const card = cardForDeckEntry(entry);
      if (section === "maybe" || !card || !(quantity > 0)) continue;
      const key = card.oracleId || card.oracle_id || normalizeCardName(card.name || nameOf(card));
      if (!groups.has(key)) groups.set(key, { key, card, used: 0, decks: new Map() });
      const group = groups.get(key);
      group.used += quantity;
      if (!group.decks.has(deck.id)) group.decks.set(deck.id, { deck, counts: { commander: 0, main: 0, side: 0 } });
      group.decks.get(deck.id).counts[section] += quantity;
    }
  }
  return [...groups.values()]
    .map(group => ({ ...group, owned: sameCardNameOwnedTotal(group.card, collection), decks: [...group.decks.values()] }))
    .sort((a, b) => nameOf(a.card).localeCompare(nameOf(b.card), "ja"));
}

let deckTab = "list";
function setDeckTab(tab) {
  deckTab = tab === "inUse" ? "inUse" : "list";
  document.querySelectorAll("[data-deck-tab]").forEach(button => {
    const active = button.dataset.deckTab === deckTab;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", active ? "true" : "false");
  });
  document.querySelector("#decksView .deck-list-filter").hidden = deckTab !== "list";
  els.deckList.hidden = deckTab !== "list";
  $("#inUseCardsPanel").hidden = deckTab !== "inUse";
  if (deckTab === "inUse") renderInUseCards();
}

// 使用中カード's 詳細検索: the same color (identity), mana value and card type choices as card search, read from the
// card data already stored with each card, so it works offline. Cards stored without that data may fall outside.
function inUseCardMatchesFilters(card, { color = "", mana = "", type = "" } = {}) {
  const identity = card?.colorIdentity || card?.color_identity || card?.colors || [];
  if (color && !(color === "C" ? identity.length === 0 : color === "M" ? identity.length > 1 : identity.includes(color))) return false;
  const manaValue = Number(card?.manaValue ?? card?.cmc ?? 0);
  if (mana && !(mana === "7+" ? manaValue >= 7 : manaValue === Number(mana))) return false;
  const typeLine = String(card?.typeLine || card?.type_line || "").toLowerCase();
  return !type || typeLine.includes(type.toLowerCase());
}
function inUseFilterValues() {
  return { color: $("#inUseColor").value, mana: $("#inUseMana").value, type: $("#inUseType").value };
}
function updateInUseFilterSummary() {
  const chips = [["#inUseColor", "色"], ["#inUseMana", "マナ"], ["#inUseType", "タイプ"]]
    .filter(([selector]) => $(selector).value)
    .map(([selector, label]) => `${label}:${$(selector).selectedOptions[0]?.textContent || ""}`);
  $("#inUseFilterSummary").textContent = chips.length ? `詳細条件：${chips.join("・")}` : "詳細条件：指定なし";
}

function renderInUseCards() {
  const list = $("#inUseCardList");
  const summary = $("#inUseCardSummary");
  const deckCount = state.decks.filter(deckCountsAsInUse).length;
  if (!deckCount) {
    summary.textContent = "";
    list.innerHTML = '<div class="empty">使用中のデッキがありません。デッキ画面で状態を「使用中」か「型崩れ」にすると、そのデッキで使っているカードがここに表示されます。</div>';
    return;
  }
  const query = $("#inUseCardSearch").value.trim();
  const byPrint = state.inUseCardGrouping === "print";
  const groups = byPrint ? inUseCardPrintGroups(state.decks, state.collection) : inUseCardGroups(state.decks, state.collection);
  const filters = inUseFilterValues();
  const filtering = Boolean(query || filters.color || filters.mana || filters.type);
  updateInUseFilterSummary();
  const shown = groups.filter(group => (!query || collectionCardMatchesText(group.card, query)) && inUseCardMatchesFilters(group.card, filters));
  summary.textContent = `使用中デッキ ${deckCount}個・${byPrint ? "" : "カード "}${groups.length}${byPrint ? "行" : "種類"}${filtering ? `（${shown.length}件が該当）` : ""}`;
  list.innerHTML = shown.length ? shown.map(group => {
    const short = Math.max(0, group.used - group.owned);
    const decks = group.decks.map(({ deck, counts }) => `<button type="button" class="ghost" data-open-deck="${esc(deck.id)}"><span class="in-use-deck-name">${esc(deck.name || "名称未設定")}${deck.format ? `<span class="in-use-deck-format">${esc(deck.format)}</span>` : ""}</span><small>${["commander", "main", "side"].filter(section => counts[section] > 0).map(section => `${sectionLabel(section)} ${counts[section]}`).join("・")}</small></button>`).join("");
    return `<details class="in-use-card${short ? " short" : ""}"><summary><img class="thumb" ${localizedImageAttrs(group.card)} src="${esc(group.card.image || imageOf(group.card) || "")}" alt="" loading="lazy" decoding="async"><span class="in-use-card-main"><strong>${esc(nameOf(group.card))}</strong>${byPrint ? `<small class="in-use-card-print${group.look.finish ? " foil" : ""}">${esc(inUsePrintLabel(group))}</small>` : ""}<small>使用 ${group.used}枚・所持 ${group.owned}枚${short ? `・<b>${short}枚不足</b>` : ""}・${group.decks.length}デッキ</small></span></summary><div class="card-deck-usage-list in-use-card-decks">${decks}</div></details>`;
  }).join("") : '<div class="empty">該当するカードがありません</div>';
}

function renderDecks() {
  if (deckTab === "inUse") renderInUseCards();
  renderDeckFormatFilter();
  if (!state.decks.length) {
    finishDeckListReorderMode();
    els.deckList.innerHTML = '<div class="empty">「新規デッキ」からデッキを作成できます</div>';
    return;
  }
  let migrated = false;
  const visibleDecks = visibleDeckList(state.decks, state.deckFormatFilter, state.deckInUseOnly, state.deckBrokenOnly);
  if (!visibleDecks.length) {
    finishDeckListReorderMode();
    els.deckList.innerHTML = `<div class="empty">${esc(state.deckFormatFilter)}${state.deckInUseOnly || state.deckBrokenOnly ? `の${[state.deckInUseOnly && "使用中", state.deckBrokenOnly && "型崩れ"].filter(Boolean).join("・")}` : ""}のデッキはまだありません</div>`;
    return;
  }
  if (deckListReorderSelection && !visibleDecks.some(deck => deck.id === deckListReorderSelection)) {
    finishDeckListReorderMode();
  }
  els.deckList.innerHTML = visibleDecks.map(deck => {
    const cover = deckCoverReplacements.get(deck.coverImage) || deck.coverImage;
    migrated = ensureDeckDates(deck) || migrated;
    const total = deck.entries.filter(entry => isDeckBuildSection(entry.section)).reduce((sum, entry) => sum + entry.quantity, 0);
    const missing = missingCount(deck);
    const selected = deckListReorderMode && deckListReorderSelection === deck.id;
    return `<button type="button" class="deck-tile${deck.coverImage ? " has-cover" : ""}${selected ? " deck-list-reorder-selected" : ""}" data-id="${deck.id}">${deck.coverImage ? `<span class="deck-cover-art"><img class="deck-cover-image${isCroppedDeckCover(cover) ? " deck-cover-cropped" : ""}" src="${esc(deckCoverArtUrl(cover))}" alt="" loading="lazy" decoding="async"></span>` : ""}<div class="deck-tile-info"><span class="eyebrow">${esc(deck.format)}</span>${deckStatus(deck) === "inUse" ? '<span class="deck-in-use-badge">使用中</span>' : ""}${deckStatus(deck) === "broken" ? `<span class="deck-in-use-badge deck-broken-badge">型崩れ${deckLentTotal(deck) ? ` 抜き${deckLentTotal(deck)}` : ""}</span>` : ""}<h2>${esc(deck.name)}</h2><span class="deck-total">${total}</span> 枚<p>${deck.entries.length}種類${missing ? ` · <b>${missing}枚不足</b>` : " · 所持内で構築可能"}</p><small class="deck-date-line">作成 ${formatDeckDate(deck.createdAt)} · 更新 ${formatDeckDate(deck.updatedAt)}</small></div></button>`;
  }).join("");
  if (migrated) persist();
  els.deckList.querySelectorAll(".deck-tile").forEach(button => {
    const deck = state.decks.find(item => item.id === button.dataset.id);
    attachDeckTileHandlers(button, deck);
  });
  repairDeckCovers();
}

function newDeck() {
  flushDeckTextSave();
  const now = Date.now();
  state.editingDeck = { id: uid(), name: "新しいデッキ", format: state.deckFormatFilter || "統率者戦", memo: "", entries: [], createdAt: now, updatedAt: now };
  els.deleteDeckButton.hidden = true;
  fillDeckDialog();
}

// Headings may carry a count: "Sideboard (15)", "クリーチャー：20".
const DECK_IMPORT_HEADINGS = [
  ["side", /^(sideboard|side board|side|サイド|サイドボード|companion|相棒)$/i],
  ["main", /^(deck|main|maindeck|main deck|mainboard|main board|デッキ|メイン|メインデッキ|メインボード)$/i],
  ["commander", /^(commander|commanders|統率者)$/i],
  ["maybe", /^(maybeboard|maybe board|considering|候補|候補カード)$/i],
  // Card type headings only group the list.
  ["", /^(creatures?|instants?|sorcer(y|ies)|lands?|basic lands?|enchantments?|artifacts?|planeswalkers?|battles?|spells?|other spells|クリーチャー|インスタント|ソーサリー|土地|基本土地|エンチャント|アーティファクト|プレインズウォーカー|バトル|呪文)$/i],
];
function deckImportHeading(line) {
  const text = line.replace(/\s*[:：]?\s*[(（]?\s*\d*\s*枚?\s*[)）]?$/, "").trim();
  return DECK_IMPORT_HEADINGS.find(([, pattern]) => pattern.test(text))?.[0];
}

// "Lightning Bolt (M10) 146 *F*" (Arena, Moxfield), "[M10:146] Lightning Bolt" (XMage) and 《稲妻》
// -> the card name, with the set code and collector number where the list gives them.
function deckImportCardParts(text) {
  let name = text.trim(), set = "", number = "";
  const front = name.match(/^\[([^\]:]+):([^\]:]+)\]\s*(.*)$/);
  if (front) [, set, number, name] = front;
  name = name.replace(/(\s+\*[A-Z]+\*)+$/, "");
  const back = name.match(/^(.+?)\s+[(\[]([A-Z0-9]{2,6})[)\]](?:\s+([\w★†*+-]+))?$/);
  if (back) [, name, set, number = ""] = back;
  set = set.trim().toLowerCase();
  // XXX is this app's own XMage export for "unknown"; Arena writes Dominaria as DAR.
  if (set === "xxx") set = number = "";
  return { name: name.replace(/^《(.+)》$/, "$1").trim(), set: set === "dar" ? "dom" : set, number: number.trim() };
}

function parseDeckImportText(text) {
  const rows = [];
  const skipped = [];
  let section = "main", sawCards = false, name = "", about = false;
  const lines = String(text || "").replace(/^\ufeff/, "").replace(/\r\n?/g, "\n").split("\n")
    .map(line => line.replace(/\u3000/g, " ").trim().replace(/^(SB:\s*)?[０-９]+/, digits => digits.normalize("NFKC")));
  // Without headings a blank line starts the sideboard (Magic Online); with them it is only spacing.
  const blankStartsSide = !lines.some(line => /^(SB:|\/\/\s*sideboard)/i.test(line) || ["side", ""].includes(deckImportHeading(line)));
  lines.forEach((line, index) => {
    if (!line) {
      if (sawCards && section === "commander") section = "main";
      else if (sawCards && blankStartsSide) section = "side";
      return;
    }
    if (/^(\/\/|#)/.test(line)) {
      const heading = deckImportHeading(line.replace(/^(\/\/|#)+\s*/, ""));
      if (heading) section = heading;
      return;
    }
    const heading = deckImportHeading(line);
    if (heading !== undefined) {
      if (heading) section = heading;
      return;
    }
    if (/^about$/i.test(line)) { about = true; return; }
    const title = line.match(/^NAME:\s*(.+)$/) || (about && !sawCards && line.match(/^Name\s+(.+)$/));
    if (title) { name = title[1].trim(); return; }
    if (/^(LAYOUT |AUTHOR:)/.test(line)) return;
    const single = /^SB:/i.test(line);
    const body = line.replace(/^SB:\s*/i, "");
    const front = body.match(/^(\d+)\s*(?:[x×]|枚)?(?:\s+|(?=《))(.+)$/i);
    const back = front ? null : body.match(/^(.+?)\s*[x×]\s*(\d+)$/i);
    if (!front && !back) {
      skipped.push({ line: index + 1, text: line, reason: "形式を読み取れませんでした" });
      return;
    }
    const quantity = Number(front ? front[1] : back[2]);
    const card = deckImportCardParts(front ? front[2] : back[1]);
    if (!quantity || !card.name) {
      skipped.push({ line: index + 1, text: line, reason: "枚数またはカード名が不正です" });
      return;
    }
    rows.push({ line: index + 1, quantity, ...card, section: single ? "side" : section });
    sawCards = true;
  });
  return { rows, skipped, name };
}

function escapeScryfallText(value) {
  return String(value || "").replaceAll("\\", "\\\\").replaceAll('"', '\\"');
}

function deckImportNames(name) {
  const names = [String(name || "").trim()];
  // Accept Japanese / English notation, while preserving multi-face " // " names.
  if (!name.includes("//") && isJapanese(name)) {
    const parts = name.split("/").map(part => part.trim());
    if (parts.length === 2 && isJapanese(parts[0]) && !isJapanese(parts[1])) names.push(...parts);
  }
  for (const [english, japanese] of JP_STANDALONE_NAMES) {
    if (names.some(value => normalizeCardName(value) === normalizeCardName(japanese))) names.push(english);
  }
  return [...new Set(names)];
}

function deckImportCardMatches(card, names) {
  const localized = applyJpIndexToCard({ ...card, _preferJpDisplay: true });
  // Only the full title or front face identifies the imported card, never its spell/back face.
  const titles = [card.name, card.printed_name, localized.jpName,
    card.card_faces?.[0]?.name, card.card_faces?.[0]?.printed_name,
    localized.card_faces?.[0]?.printed_name].filter(Boolean).map(normalizeCardName);
  return names.some(name => titles.includes(normalizeCardName(name)));
}

// A search that failed (no connection, Scryfall busy) throws, so the row is reported as such, not as "not found".
// Scryfall answers 404 when nothing matches: that one is a normal "not found".
class DeckImportSearchError extends Error {}
function throwIfSearchFailed(result) {
  const status = Number(result.error?.status) || 0;
  if (result.ok || status === 404) return;
  const error = new DeckImportSearchError(result.error?.details || "search failed");
  // Scryfall's "too many requests" answer cannot be read by a browser: it looks like a lost connection (no status).
  error.temporary = !status || status === 429;
  throw error;
}
async function findCardForDeckImport(name, beforeSearch = async () => {}) {
  const preferredLang = isJapanese(name) ? "ja" : "en";
  const names = deckImportNames(name);
  for (const target of names) {
    const exactName = escapeScryfallText(target);
    for (const query of [`!"${exactName}" lang:${preferredLang}`, `!"${exactName}"`]) {
      await beforeSearch();
      const result = await fetchScryfallSearch(query, { unique: "cards", order: "name" });
      throwIfSearchFailed(result);
      const card = result.ok && result.data.data?.find(card => deckImportCardMatches(card, names));
      if (card) return applyJpIndexToCard(card);
    }
  }
  await beforeSearch();
  const exactCandidates = await fetchSearchCandidates(name, "", preferredLang, true, 30);
  if (!exactCandidates.cards.length && exactCandidates.error) throwIfSearchFailed({ ok: false, error: exactCandidates.error });
  const card = exactCandidates.cards.find(card => deckImportCardMatches(card, names));
  return card ? applyJpIndexToCard(card) : null;
}

function deckImportEditionKey(set, number) {
  return `${String(set || "").toLowerCase()}/${String(number || "").toLowerCase()}`;
}
// Rows naming a set and a number: many printings per request. A Japanese name asks for the Japanese printing first.
// A printing whose name is not the row's (a wrong number) is left out; that row is then searched by name.
async function findDeckImportPrintings(rows, found, search) {
  const place = (list, cards) => list.forEach(row => {
    const card = cards.find(card => deckImportEditionKey(card.set, card.collector_number) === deckImportEditionKey(row.set, row.number) && deckImportCardMatches(card, deckImportNames(row.name)));
    if (card) found.set(row, applyJpIndexToCard(card));
  });
  const wanted = rows.filter(row => row.set && row.number);
  const japanese = wanted.filter(row => isJapanese(row.name));
  for (let index = 0; index < japanese.length; index += 20) {
    const part = japanese.slice(index, index + 20);
    const editions = part.map(row => `(set:"${escapeScryfallText(row.set)}" cn:"${escapeScryfallText(row.number)}")`).join(" or ");
    place(part, await search(async () => {
      const result = await fetchScryfallSearch(`(${editions}) lang:ja`, { unique: "prints", order: "name" });
      throwIfSearchFailed(result);
      return result.ok ? result.data.data || [] : [];
    }) || []);
  }
  const rest = wanted.filter(row => !found.has(row));
  for (let index = 0; index < rest.length; index += 75) {
    const part = rest.slice(index, index + 75);
    place(part, await search(async () => {
      let response = null;
      try { response = await fetchScryfallCollection(part.map(row => ({ set: row.set, collector_number: row.number }))); } catch {}
      if (!response?.ok) throwIfSearchFailed({ ok: false, error: { status: response?.status } });
      return (await response.json()).data || [];
    }) || []);
  }
}
// By name; when the list names a set, that set's printing of the card if there is one.
async function findDeckImportRowCard(row, beforeSearch) {
  const card = await findCardForDeckImport(row.name, beforeSearch);
  if (!card || !row.set || String(card.set || "").toLowerCase() === row.set) return card;
  await beforeSearch();
  const result = await fetchScryfallSearch(`!"${escapeScryfallText(card.name)}" set:"${escapeScryfallText(row.set)}"`, { unique: "prints", order: "name" });
  throwIfSearchFailed(result);
  const prints = (result.ok && result.data.data || []).filter(print => print.name === card.name);
  const print = prints.find(print => print.lang === (isJapanese(row.name) ? "ja" : "en")) || prints.find(print => print.lang === "en") || prints[0];
  return print ? applyJpIndexToCard(print) : card;
}
// What differs from the edition the list asked for, for the deck's memo.
function deckImportEditionNote(row, card) {
  if (!row.set) return "";
  const set = String(card.set || "").toLowerCase(), number = String(card.collector_number || "");
  if (set !== row.set || (row.number && number.toLowerCase() !== row.number.toLowerCase())) {
    return `指定の版（${[row.set.toUpperCase(), row.number].filter(Boolean).join(" ")}）が見つからず、${set.toUpperCase()} ${number} にしました`;
  }
  return isJapanese(row.name) && card.lang !== "ja" ? "この版の日本語版が見つからず、英語版にしました" : "";
}

const waitMs = ms => new Promise(resolve => setTimeout(resolve, ms));
// Scryfall allows 2 searches a second.
const DECK_IMPORT_SEARCH_GAP_MS = 500;
function deckImportPacer(wait = waitMs, now = Date.now) {
  let next = 0;
  return async () => {
    const delay = next - now();
    if (delay > 0) await wait(delay);
    next = now() + DECK_IMPORT_SEARCH_GAP_MS;
  };
}
// The picture server has no rate limit: if it answers, the connection is fine and the search itself was refused.
async function scryfallReachable() {
  if (!navigator.onLine) return false;
  try { await fetch("https://cards.scryfall.io/", { mode: "no-cors", cache: "no-store" }); return true; }
  catch { return false; }
}
// A refused search is locked out for 30 seconds: wait and search the same card again, twice at most.
// After that the error carries `stop`, so the other rows are not tried in vain.
async function deckImportWithRetry(search, { onWait, isCanceled, reachable = scryfallReachable, wait = waitMs }) {
  for (let retries = 0; ; retries++) {
    try { return await search(); }
    catch (error) {
      if (!(error instanceof DeckImportSearchError) || !error.temporary) throw error;
      if (retries === 2) { error.stop = true; throw error; }
      const busy = await reachable();
      for (let left = busy ? 31 : 5; left > 0; left--) {
        if (isCanceled()) return null;
        onWait(left, busy);
        await wait(1000);
      }
      if (isCanceled()) return null;
    }
  }
}

function pushImportedDeckEntry(entries, cardId, card, section, quantity) {
  const existing = entries.find(entry => entry.cardId === cardId && entry.section === section);
  if (existing) existing.quantity += quantity;
  else entries.push({ cardId, card, section, quantity });
}

function deckImportMemo(fileName, imported, skipped, changed = []) {
  const lines = [
    `インポート元: ${fileName}`,
    `読み込み成功: ${imported.reduce((sum, item) => sum + item.quantity, 0)}枚 / ${imported.length}行`,
  ];
  if (skipped.length) {
    lines.push("", "読み込めなかったカード:");
    skipped.forEach(item => {
      lines.push(`- ${item.quantity ? `${item.quantity} ` : ""}${item.name || item.text || ""}${item.section ? `（${sectionLabel(item.section)}）` : ""}: ${item.reason}`);
    });
  }
  if (changed.length) lines.push("", "リストと違う版で入れたカード:", ...changed.map(item => `- ${item.quantity} ${item.name}（${sectionLabel(item.section)}）: ${item.note}`));
  return lines.join("\n");
}

// Returns "" when the deck was made (or the import was canceled), or the message to show in the dialog.
async function importDeckFromText({ text, name, source }, { onProgress, onWait, isCanceled }) {
  if (!navigator.onLine) return "オンライン時のみデッキをインポートできます";
  const { rows, skipped, name: listName } = parseDeckImportText(text);
  if (!rows.length) return "読み込めるカード行がありませんでした。「4 稲妻」のように、枚数とカード名を1行ずつ入れてください。";
  const now = Date.now();
  const deck = {
    id: uid(),
    name: name || listName || "インポートデッキ",
    format: rows.some(row => row.section === "commander") ? "統率者戦" : (state.deckFormatFilter || "カジュアル"),
    memo: "",
    entries: [],
    createdAt: now,
    updatedAt: now,
  };
  const imported = [];
  const beforeSearch = deckImportPacer();
  const changed = [], printings = new Map();
  let failedSearches = 0, stopped = false;
  const retry = (search, index) => deckImportWithRetry(search, { isCanceled, onWait: (left, busy) => onWait(left, busy, index, rows.length) });
  onProgress(0, rows.length);
  try { await findDeckImportPrintings(rows, printings, search => retry(async () => { await beforeSearch(); return search(); }, 0)); }
  catch (error) {
    if (!(error instanceof DeckImportSearchError)) throw error;
    stopped = Boolean(error.stop);
  }
  for (const [index, row] of rows.entries()) {
    if (isCanceled()) return "";
    onProgress(index, rows.length);
    let card = printings.get(row);
    try {
      if (!card && stopped) throw new DeckImportSearchError("stopped");
      card ||= await retry(() => findDeckImportRowCard(row, beforeSearch), index);
    } catch (error) {
      if (!(error instanceof DeckImportSearchError)) throw error;
      stopped ||= Boolean(error.stop);
      failedSearches++;
      skipped.push({ ...row, reason: "通信エラーのため検索できませんでした" });
      continue;
    }
    if (isCanceled()) return "";
    if (!card) {
      skipped.push({ ...row, reason: "カード検索で見つかりませんでした" });
      continue;
    }
    const cardId = `scryfall-${card.id}`;
    pushImportedDeckEntry(deck.entries, cardId, deckCardSnapshot(card), row.section, row.quantity);
    imported.push(row);
    const note = deckImportEditionNote(row, card);
    if (note) changed.push({ ...row, note });
  }
  if (isCanceled()) return "";
  // Nothing was found at all (offline partway, Scryfall down, wrong names): make no empty deck.
  if (!imported.length) return failedSearches
    ? "通信エラーのため、カードを検索できませんでした。通信状態を確認して、もう一度インポートしてください。"
    : "リストのカードが見つかりませんでした。カード名を確認してください。";
  deck.memo = deckImportMemo(source, imported, skipped, changed);
  state.decks.unshift(deck);
  state.editingDeck = structuredClone(deck);
  const saved = await persist();
  renderDecks();
  els.deleteDeckButton.hidden = false;
  $("#deckImportDialog").close();
  fillDeckDialog();
  // On a conflict the imported deck stays open in the editor; 保存 adds it again.
  if (saved) showToast(failedSearches
    ? `デッキをインポートしました（${imported.length}/${rows.length}行）。通信エラーで${failedSearches}行を検索できませんでした。メモに一覧があります`
    : `デッキをインポートしました（${imported.length}/${rows.length}行）${changed.length ? `。${changed.length}行はリストと違う版です。メモに一覧があります` : ""}`, { sticky: failedSearches > 0 });
  return "";
}

// TXTインポート: paste a list, or choose a file, whose text goes into the same box to be checked first.
let deckImportFileName = "", deckImportRun = 0;
function openDeckImport() {
  deckImportFileName = "";
  $("#deckImportText").value = $("#deckImportName").value = "";
  $("#deckImportMessage").textContent = "";
  renderDeckImportSummary();
  $("#deckImportDialog").showModal();
  $("#deckImportDialog .dialog-card").scrollTop = 0;
}
function renderDeckImportSummary() {
  const { rows, skipped } = parseDeckImportText($("#deckImportText").value);
  const parts = ["commander", "main", "side", "maybe"].map(section => [section, rows.filter(row => row.section === section).reduce((sum, row) => sum + row.quantity, 0)]).filter(([, total]) => total).map(([section, total]) => `${sectionLabel(section)} ${total}枚`);
  if (skipped.length) parts.push(`読み取れない行 ${skipped.length}行（${skipped.slice(0, 3).map(item => item.line + "行目").join("、")}${skipped.length > 3 ? "ほか" : ""}）`);
  $("#deckImportSummary").textContent = parts.join("・");
  $("#runDeckImport").disabled = !rows.length;
}
async function chooseDeckImportFile(file) {
  if (!file) return;
  $("#deckImportText").value = await file.text();
  deckImportFileName = file.name;
  $("#deckImportName").value = file.name.replace(/\.[^.]+$/, "");
  $("#deckImportMessage").textContent = `「${file.name}」を読み込みました。内容を確認して「インポート」を押してください。`;
  renderDeckImportSummary();
}
async function runDeckImport() {
  const run = ++deckImportRun, controls = ["#deckImportText", "#deckImportName", "#chooseDeckImportFile", "#runDeckImport"].map(selector => $(selector));
  const message = $("#deckImportMessage");
  controls.forEach(control => { control.disabled = true; });
  try {
    const text = $("#deckImportText").value;
    const result = await importDeckFromText({ text, name: $("#deckImportName").value.trim(), source: deckImportFileName || "貼り付けたリスト" }, {
      onProgress: (done, total) => { if (run === deckImportRun) message.textContent = `カードを検索中… ${done + 1}/${total}行`; },
      onWait: (left, busy, done, total) => { if (run === deckImportRun) message.textContent = `${busy ? "検索が混み合っています。" : "通信が途切れました。"}あと${left}秒で続きから再開します（${done + 1}/${total}行）`; },
      isCanceled: () => run !== deckImportRun,
    });
    if (run === deckImportRun) message.textContent = result;
  } catch (error) {
    console.error(error);
    if (run === deckImportRun) message.textContent = "デッキのインポートに失敗しました";
  } finally {
    // Closing the dialog cancels the run and frees the controls itself.
    if (run === deckImportRun) { controls.forEach(control => { control.disabled = false; }); renderDeckImportSummary(); }
  }
}
function cancelDeckImport() {
  deckImportRun++;
  ["#deckImportText", "#deckImportName", "#chooseDeckImportFile", "#runDeckImport"].forEach(selector => { $(selector).disabled = false; });
}

// Collection import and export. A CSV is read by its column names, so Mythic Tools, ManaBox, Moxfield and this app's own
// files all work; anything else is read as a plain list, like a deck's.
const COLLECTION_CSV_COLUMNS = {
  quantity: ["quantity", "count", "qty", "枚数"],
  name: ["card name", "name", "card", "カード名"],
  japaneseName: ["japanese name", "日本語名"],
  set: ["set code", "edition code", "set", "edition", "セット"],
  number: ["collector number", "card number", "collector #", "number", "番号"],
  language: ["language", "lang", "言語"],
  finish: ["finish", "foil", "printing", "仕様"],
  condition: ["condition", "状態"],
  scryfallId: ["scryfall id"],
  location: ["container name", "binder name", "folder name", "location", "保管場所"],
};
function parseDelimitedText(text, delimiter) {
  const rows = [];
  let cells = [], cell = "", quoted = false, line = 1, start = 1;
  const endCell = () => { cells.push(cell); cell = ""; };
  const endRow = () => { endCell(); rows.push({ line: start, cells }); cells = []; };
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === "\n") line++;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[index + 1] === '"') { cell += '"'; index++; }
      else quoted = false;
    } else if (char === '"' && !cell) quoted = true;
    else if (char === delimiter) endCell();
    else if (char === "\n") { endRow(); start = line; }
    else cell += char;
  }
  if (cell || cells.length) endRow();
  return rows.filter(row => row.cells.some(value => value.trim()));
}
function collectionCsvLanguage(value) {
  const text = String(value || "").trim().toLowerCase().replace(/[_-]/g, " ");
  const names = { jp: "ja", japanese: "ja", 日本語: "ja", english: "en", 英語: "en", german: "de", french: "fr", italian: "it", spanish: "es", portuguese: "pt", russian: "ru", korean: "ko",
    "chinese simplified": "zhs", "simplified chinese": "zhs", "chinese traditional": "zht", "traditional chinese": "zht" };
  return names[text] || (CARD_LANGUAGE_LABELS.has(text) ? text : "");
}
function collectionCsvFinish(value) {
  const text = String(value || "").trim().toLowerCase();
  if (/etched/.test(text)) return "etched";
  return /^(foil|true|yes|1|premium|surge foil)$/.test(text) ? "foil" : "normal";
}
function collectionCsvCondition(value) {
  const text = String(value || "").trim().toLowerCase();
  // ManaBox grades as Cardmarket does, where "light played" is below "good".
  const manaBox = { mint: "NM", near_mint: "NM", excellent: "SP", good: "MP", light_played: "MP", played: "HP", poor: "Poor" }[text];
  if (manaBox) return manaBox;
  const word = text.replace(/[_-]/g, " ");
  // Mythic Tools writes M, NM, EX, G, LP, PL and P.
  if (/damaged|^dmg$|^d$|^poor$|^pr$|^po$|^p$/.test(word)) return "Poor";
  if (/heav|^hp$|^pl$/.test(word)) return "HP";
  if (/moderate|^mp$|^gd?$/.test(word)) return "MP";
  if (/light|slight|^lp$|^sp$|^ex$/.test(word)) return "SP";
  return "NM";
}
// null when the text is not a CSV with a card column.
function parseCollectionCsv(text) {
  const lines = text.split("\n");
  let skippedLines = 0;
  while (lines.length && (!lines[0].trim() || /^"?sep=/i.test(lines[0].trim()))) { lines.shift(); skippedLines++; }
  const head = lines[0] || "";
  const delimiter = [",", ";", "\t"].map(value => [head.split(value).length, value]).sort((a, b) => b[0] - a[0])[0];
  if (delimiter[0] < 2) return null;
  const [header, ...body] = parseDelimitedText(lines.join("\n"), delimiter[1]);
  const titles = header.cells.map(value => value.trim().toLowerCase().replace(/_/g, " ").replace(/^scryfallid$/, "scryfall id"));
  const columns = Object.fromEntries(Object.entries(COLLECTION_CSV_COLUMNS).map(([field, names]) => [field, names.map(name => titles.indexOf(name)).find(index => index >= 0) ?? -1]));
  if ((columns.name < 0 && columns.scryfallId < 0) || Object.values(columns).filter(index => index >= 0).length < 2) return null;
  const rows = [], skipped = [];
  for (const { line, cells } of body) {
    const read = field => columns[field] < 0 ? "" : String(cells[columns[field]] ?? "").trim();
    const count = columns.quantity < 0 ? "1" : read("quantity"), quantity = Number(count);
    const name = read("name") || read("japaneseName"), set = read("set").toLowerCase(), scryfallId = read("scryfallId").toLowerCase();
    const at = line + skippedLines;
    if (count === "0") continue;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99999) { skipped.push({ line: at, name: name || cells.join(","), reason: "枚数を読み取れませんでした" }); continue; }
    if (!name && !scryfallId) { skipped.push({ line: at, name: cells.join(","), reason: "カード名がありません" }); continue; }
    rows.push({ line: at, quantity, name,
      // A column named "Edition" may hold the set's full name, which is no code.
      set: /^[a-z0-9]{2,6}$/.test(set) ? set : "", number: read("number"),
      scryfallId: /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(scryfallId) ? scryfallId : "",
      language: collectionCsvLanguage(read("language")), finish: columns.finish < 0 ? "" : collectionCsvFinish(read("finish")),
      condition: collectionCsvCondition(read("condition")), location: read("location") });
  }
  return { csv: true, rows, skipped };
}
function parseCollectionImportText(value) {
  const text = String(value || "").replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  const csv = parseCollectionCsv(text);
  if (csv) return csv;
  const list = parseDeckImportText(text), lines = text.split("\n");
  return { csv: false, skipped: list.skipped.map(item => ({ line: item.line, name: item.text, reason: item.reason })),
    rows: list.rows.map(row => ({ line: row.line, quantity: row.quantity, name: row.name, set: row.set, number: row.number, scryfallId: "",
      language: isJapanese(row.name) ? "ja" : "", finish: /\*E\*/.test(lines[row.line - 1]) ? "etched" : /\*F\*/.test(lines[row.line - 1]) ? "foil" : "", condition: "NM", location: "" })) };
}
// Excel in Japanese saves a CSV as Shift_JIS.
function decodeImportFile(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { return new TextDecoder("shift_jis").decode(bytes); }
}

// Finds each row's card: by Scryfall ID, then by set and number (both many per request), then by name.
// Returns { items: [{ row, card, note }], failed: [{ ...row, reason }] }; null when canceled.
async function findCollectionImportCards(rows, { onProgress, onWait, isCanceled }) {
  const found = new Map(), named = new Set(), pace = deckImportPacer();
  const retry = search => deckImportWithRetry(search, { isCanceled, onWait: (left, busy) => onWait(left, busy, found.size, rows.length) });
  const report = () => onProgress(found.size, rows.length);
  const fetchMany = async (list, keyOf, identifierOf, cardKeys, accepts = () => true) => {
    const keys = [...new Map(list.map(row => [keyOf(row), row])).values()];
    for (let index = 0; index < keys.length && !isCanceled(); index += 75) {
      const part = keys.slice(index, index + 75);
      const cards = await retry(async () => {
        await pace();
        let response = null;
        try { response = await fetchScryfallCollection(part.map(identifierOf)); } catch {}
        if (!response?.ok) throwIfSearchFailed({ ok: false, error: { status: response?.status } });
        return (await response.json()).data || [];
      }) || [];
      const byKey = new Map(cards.map(card => [cardKeys(card), card])), wanted = new Set(part.map(keyOf));
      for (const row of list) {
        const card = wanted.has(keyOf(row)) && byKey.get(keyOf(row));
        if (card && accepts(row, card)) found.set(row, card);
      }
      report();
    }
  };
  report();
  let broken = null;
  const missing = [];
  try {
    await fetchMany(rows.filter(row => row.scryfallId), row => row.scryfallId, row => ({ id: row.scryfallId }), card => card.id);
    // A name in another language cannot be compared; an English or unknown one must be the card's, or the number is wrong.
    await fetchMany(rows.filter(row => !found.has(row) && row.set && row.number), row => deckImportEditionKey(row.set, row.number), row => ({ set: row.set, collector_number: row.number }),
      card => deckImportEditionKey(card.set, card.collector_number), (row, card) => !row.name || !["", "en"].includes(row.language) || deckImportCardMatches(card, deckImportNames(row.name)));
    for (const row of rows) {
      if (isCanceled()) return null;
      if (found.has(row)) continue;
      const card = row.name ? await retry(() => findDeckImportRowCard(row, pace)) : null;
      if (card) { found.set(row, card); named.add(row); } else missing.push(row);
      report();
    }
    // Set and number give the English card: a Japanese row then needs its Japanese printing.
    const wantsJapanese = [...found].filter(([row, card]) => (row.language || card.lang) === "ja" && card.lang !== "ja");
    const baseOf = card => stampedBasePrint(card) || { set: String(card.set).toLowerCase(), number: String(card.collector_number) };
    const editions = [...new Map(wantsJapanese.map(([, card]) => { const base = baseOf(card); return [deckImportEditionKey(base.set, base.number), base]; })).values()], japanese = new Map();
    for (let index = 0; index < editions.length && !isCanceled(); index += 20) {
      const query = editions.slice(index, index + 20).map(base => `(set:"${escapeScryfallText(base.set)}" cn:"${escapeScryfallText(base.number)}")`).join(" or ");
      const cards = await retry(async () => {
        await pace();
        const result = await fetchScryfallSearch(`(${query}) lang:ja`, { unique: "prints", order: "name" });
        throwIfSearchFailed(result);
        return result.ok ? result.data.data || [] : [];
      }) || [];
      cards.forEach(card => japanese.set(deckImportEditionKey(card.set, card.collector_number), card));
    }
    for (const [row, card] of wantsJapanese) {
      const base = baseOf(card), match = japanese.get(deckImportEditionKey(base.set, base.number));
      found.set(row, await japaneseImportCard(card, match?.oracle_id === card.oracle_id ? match : null));
    }
  } catch (error) {
    if (!(error instanceof DeckImportSearchError)) throw error;
    broken = error;
  }
  if (isCanceled()) return null;
  const items = [], failed = missing.map(row => ({ ...row, reason: "カードが見つかりませんでした" })), notFound = new Set(missing);
  for (const row of rows) {
    if (notFound.has(row)) continue;
    const raw = found.get(row), language = row.language || raw?.lang;
    // After a lost connection a Japanese row may still hold the English card: leave it for the next try.
    if (!raw || (broken && language === "ja" && raw.lang !== "ja")) { failed.push({ ...row, reason: "通信エラーのため検索できませんでした" }); continue; }
    const card = withReviewedJpImage(applyJpIndexToCards([{ ...raw, _preferJpDisplay: language === "ja" }])[0]);
    items.push({ row, card, note: collectionImportNote(row, card, named.has(row)) });
  }
  return { items, failed: failed.sort((a, b) => a.line - b.line) };
}
// The Japanese version of an English print, from the same sources as the version picker; else the English card itself.
async function japaneseImportCard(card, japanese) {
  const stamped = stampedBasePrint(card);
  if (japanese) return stamped ? stampedJpVariant(card, applyJpIndexToCards([{ ...japanese, _preferJpDisplay: true }])[0]) : japanese;
  const reviewed = (await reviewedJapanesePrintsFor(card)).find(item => reviewedPrintMatches(item, card));
  if (reviewed) return reviewedJpVariantForCard(card, reviewed);
  const english = stamped ? { ...card, id: "", scryfallId: "", set: stamped.set, collector_number: stamped.number } : card, indexed = jpIndexForCard(english);
  const variant = jpIndexAddsJapanesePrint(indexed) && indexed.images?.normal && jpIndexImageMatchesCard(indexed, english) ? supplementalJpVariantForCard(english) : null;
  if (variant) return stamped ? stampedJpVariant(card, variant) : variant;
  return card;
}
function collectionImportNote(row, card, byName) {
  const edition = `${String(card.set || "").toUpperCase()} #${card.collector_number || ""}`;
  if (byName && row.set) return String(card.set).toLowerCase() !== row.set || row.number ? `書かれた版（${[row.set.toUpperCase(), row.number].filter(Boolean).join(" #")}）が見つからず、${edition}になります` : "";
  if (byName) return `版が書かれていないため、${edition}になります`;
  return row.language === "ja" && card.lang !== "ja" ? "日本語版の画像がなく、英語版の画像になります（言語は日本語で登録）" : "";
}

// What the import does to the collection, without changing it. Lots are told apart by print, language, 仕様, 状態 and
// (when places are used) 保管場所. "fill" only tops up to the file's count, so reading one file twice adds nothing.
function planCollectionImport(items, collection, { mode, useLocation }) {
  const keyOf = lot => [String(lot.set || "").toLowerCase(), String(lot.collectorNumber || "").toLowerCase(), lot.language || "", lot.finish || "normal", normalizeCardCondition(lot.condition), useLocation ? String(lot.location || "").trim() : ""].join("|");
  const wanted = new Map();
  for (const { row, card } of items) {
    const lot = { ...compactCard(card), quantity: row.quantity, language: row.language || card.lang || "en", finish: row.finish || defaultCardFinish(card), condition: row.condition, location: useLocation ? row.location : "" };
    const key = keyOf(lot), same = wanted.get(key);
    if (same) same.quantity += row.quantity; else wanted.set(key, lot);
  }
  const owned = new Map();
  collection.forEach(lot => { const key = keyOf(lot); if (owned.has(key)) owned.get(key).push(lot); else owned.set(key, [lot]); });
  const added = [], raised = new Map();
  let addedCards = 0, raisedCards = 0, unchanged = 0;
  for (const [key, lot] of wanted) {
    const lots = owned.get(key);
    if (!lots) { added.push(lot); addedCards += lot.quantity; continue; }
    const have = lots.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0);
    const more = mode === "add" ? lot.quantity : Math.max(0, lot.quantity - have);
    if (!more) { unchanged++; continue; }
    raised.set(lots[0], more); raisedCards += more;
  }
  return { added, addedCards, raised: raised.size, raisedCards, unchanged,
    collection: [...added, ...collection.map(lot => raised.has(lot) ? { ...lot, quantity: Math.max(0, Number(lot.quantity) || 0) + raised.get(lot) } : lot)] };
}

let collectionImportRun = 0, collectionImportFound = null, collectionImportBefore = null;
const collectionImportOptions = () => ({ mode: $("#collectionImportMode").value, useLocation: !$("#collectionImportLocationRow").hidden && $("#collectionImportLocation").checked });
function openCollectionImport() {
  $("#collectionImportText").value = "";
  $("#collectionImportMode").value = "fill";
  $("#collectionImportLocation").checked = true;
  resetCollectionImport();
  $("#collectionImportDialog").showModal();
  $("#collectionImportDialog .dialog-card").scrollTop = 0;
}
function resetCollectionImport(message = "") {
  collectionImportFound = collectionImportBefore = null;
  $("#collectionImportMessage").textContent = message;
  $("#collectionImportResult").hidden = true;
  $("#undoCollectionImport").hidden = true;
  $("#checkCollectionImport").hidden = false;
  const { csv, rows, skipped } = parseCollectionImportText($("#collectionImportText").value);
  const places = [...new Set(rows.map(row => row.location).filter(Boolean))];
  $("#collectionImportLocationRow").hidden = !places.length;
  $("#collectionImportLocationNames").textContent = places.length ? `（${places.slice(0, 3).join("、")}${places.length > 3 ? ` ほか${places.length - 3}件` : ""}）` : "";
  $("#collectionImportSummary").textContent = rows.length || skipped.length ? [csv ? "CSVとして読み取り" : "リストとして読み取り", `${rows.length}行・${rows.reduce((sum, row) => sum + row.quantity, 0)}枚`, skipped.length ? `読み取れない行 ${skipped.length}行` : ""].filter(Boolean).join("・") : "";
  $("#checkCollectionImport").disabled = !rows.length;
}
async function chooseCollectionImportFile(file) {
  if (!file) return;
  $("#collectionImportText").value = decodeImportFile(await file.arrayBuffer());
  resetCollectionImport(`「${file.name}」を読み込みました。「内容を確認」を押してください。`);
}
function setCollectionImportBusy(busy) {
  ["#collectionImportText", "#chooseCollectionImportFile", "#checkCollectionImport", "#runCollectionImport", "#undoCollectionImport", "#collectionImportMode", "#collectionImportLocation"].forEach(selector => { $(selector).disabled = busy; });
}
// Step 1: look the cards up and show what would change. Nothing is saved yet.
async function checkCollectionImport() {
  const message = $("#collectionImportMessage");
  if (!navigator.onLine) { message.textContent = "カードの検索に通信が必要です。オンラインで試してください。"; return; }
  const run = ++collectionImportRun, current = () => run === collectionImportRun;
  const { rows, skipped } = parseCollectionImportText($("#collectionImportText").value);
  setCollectionImportBusy(true);
  try {
    const result = await findCollectionImportCards(rows, {
      onProgress: (done, total) => { if (current()) message.textContent = `カードを検索中… ${done}/${total}行`; },
      onWait: (left, busy, done, total) => { if (current()) message.textContent = `${busy ? "検索が混み合っています。" : "通信が途切れました。"}あと${left}秒で続きから再開します（${done}/${total}行）`; },
      isCanceled: () => !current(),
    });
    if (!current() || !result) return;
    message.textContent = "";
    collectionImportFound = { items: result.items, failed: [...skipped, ...result.failed].sort((a, b) => a.line - b.line) };
    $("#checkCollectionImport").hidden = true;
    renderCollectionImportPlan();
    $("#collectionImportResult").scrollIntoView({ block: "nearest" });
  } catch (error) {
    console.error(error);
    if (current()) message.textContent = "カードの検索に失敗しました。もう一度試してください。";
  } finally {
    if (current()) { setCollectionImportBusy(false); $("#runCollectionImport").disabled = !collectionImportChanges(); }
  }
}
function collectionImportChanges() {
  if (!collectionImportFound) return 0;
  const plan = planCollectionImport(collectionImportFound.items, state.collection, collectionImportOptions());
  return plan.addedCards + plan.raisedCards;
}
function renderCollectionImportPlan() {
  if (!collectionImportFound || collectionImportBefore) return;
  const { items, failed } = collectionImportFound, plan = planCollectionImport(items, state.collection, collectionImportOptions());
  const notes = items.filter(item => item.note), total = plan.addedCards + plan.raisedCards;
  $("#collectionImportResult").hidden = false;
  $("#collectionImportCounts").innerHTML = [
    ["新しく登録", `${plan.added.length}種類・${plan.addedCards}枚`],
    ["枚数を増やす", `${plan.raised}種類・＋${plan.raisedCards}枚`],
    ["そのまま", `${plan.unchanged}種類`],
    ...(failed.length ? [["登録できない行", `${failed.length}行`]] : []),
  ].map(([label, value]) => `<li><span>${label}</span><b>${value}</b></li>`).join("");
  const list = (selector, title, rows) => {
    $(selector).hidden = !rows.length;
    $(`${selector} summary`).textContent = `${title}（${rows.length}行）`;
    $(`${selector} ul`).innerHTML = rows.slice(0, 200).map(row => `<li><b>${row.line}行目 ${esc(row.name)}</b><span>${esc(row.text)}</span></li>`).join("") + (rows.length > 200 ? `<li>ほか${rows.length - 200}行</li>` : "");
  };
  list("#collectionImportFailed", "登録できない行", failed.map(item => ({ line: item.line, name: item.name || item.scryfallId, text: item.reason })));
  list("#collectionImportNotes", "確認してほしい行", notes.map(({ row, card, note }) => ({ line: row.line, name: nameOf(card), text: note })));
  $("#runCollectionImport").hidden = false;
  $("#runCollectionImport").disabled = !total;
  $("#runCollectionImport").textContent = total ? `コレクションに${total}枚を登録` : "登録するカードはありません";
}
// Step 2: planned again on the collection as it is now, saved in one write, and undoable until the dialog closes.
async function runCollectionImport() {
  if (!collectionImportFound) return;
  const before = state.collection, plan = planCollectionImport(collectionImportFound.items, before, collectionImportOptions());
  const message = $("#collectionImportMessage"), total = plan.addedCards + plan.raisedCards;
  if (!total) return;
  setCollectionImportBusy(true);
  try {
    state.collection = plan.collection;
    if (!(await persist(["collection"]))) {
      message.textContent = "別の画面で保存された内容があったため、登録していません。最新の内容で枚数を出し直しました。確認して、もう一度押してください。";
      renderCollectionImportPlan();
      return;
    }
    collectionImportBefore = { collection: before, saved: plan.collection };
    $("#runCollectionImport").hidden = true;
    $("#undoCollectionImport").hidden = false;
    message.textContent = `${total}枚をコレクションに登録しました。`;
    showToast(`${total}枚をコレクションに登録しました`);
  } catch (error) {
    console.error(error);
    state.collection = before;
    message.textContent = error?.name === "QuotaExceededError" ? "端末の保存領域が不足しているため、登録できませんでした。" : "保存できませんでした。コレクションは変わっていません。";
  } finally {
    setCollectionImportBusy(false);
    renderCollection(); renderBackupSummary();
  }
}
async function undoCollectionImport() {
  // Only while the collection is still the one this import saved.
  const undo = collectionImportBefore;
  if (!undo) return;
  if (state.collection !== undo.saved) { resetCollectionImport("登録のあとにコレクションが変わったため、取り消せませんでした。"); return; }
  setCollectionImportBusy(true);
  try {
    state.collection = undo.collection;
    const saved = await persist(["collection"]);
    resetCollectionImport(saved ? "登録を取り消しました。" : "別の画面で保存された内容があったため、取り消せませんでした。");
  } catch (error) {
    console.error(error);
    state.collection = undo.saved;
    $("#collectionImportMessage").textContent = "取り消しを保存できませんでした。";
  } finally {
    setCollectionImportBusy(false);
    $("#checkCollectionImport").disabled = !parseCollectionImportText($("#collectionImportText").value).rows.length;
    renderCollection(); renderBackupSummary();
  }
}
function closeCollectionImport() {
  collectionImportRun++;
  const imported = Boolean(collectionImportBefore);
  collectionImportFound = collectionImportBefore = null;
  setCollectionImportBusy(false);
  // Japanese lots get the English card's price as usual, once the import can no longer be undone.
  if (imported) { hydrateEnglishPriceFallbacks(); if (state.editingDeck && els.deckDialog.open) renderDeckEditor(); }
}

// The cards 絞り込み leaves in the list, for exporting only those.
let collectionShownCards = [];
function csvLine(values) {
  return values.map(value => /[",\r\n]/.test(String(value ?? "")) ? `"${String(value).replaceAll('"', '""')}"` : String(value ?? "")).join(",");
}
// "csv" uses Mythic Tools' column names plus the Japanese name; "manabox" is the layout most other apps read.
function buildCollectionExportText(cards, format) {
  const lots = cards.filter(card => Number(card.quantity) > 0);
  if (!lots.length) return "";
  const finish = card => cardFinishKind(card) || "";
  if (format === "csv") return [
    csvLine(["Card Name", "Japanese Name", "Set Code", "Set Name", "Collector Number", "Language", "Quantity", "Condition", "Finish", "Scryfall ID", "Container Type", "Container Name"]),
    ...lots.map(card => csvLine([card.name || nameOf(card), deckExportJapaneseName(card), String(card.set || "").toLowerCase(), card.setName, card.collectorNumber, card.language, card.quantity, normalizeCardCondition(card.condition), finish(card) || "nonfoil", card.scryfallId, card.location ? "binder" : "", card.location])),
  ].join("\r\n");
  if (format === "manabox") {
    const conditions = { NM: "near_mint", SP: "excellent", MP: "good", HP: "played", Poor: "poor" };
    return [
      csvLine(["Name", "Set code", "Set name", "Collector number", "Foil", "Rarity", "Quantity", "ManaBox ID", "Scryfall ID", "Purchase price", "Misprint", "Altered", "Condition", "Language", "Purchase price currency"]),
      ...lots.map(card => csvLine([card.name || nameOf(card), String(card.set || "").toUpperCase(), card.setName, card.collectorNumber, finish(card) || "normal", "", card.quantity, "", card.scryfallId, "", "false", "false", conditions[normalizeCardCondition(card.condition)] || "near_mint", card.language, ""])),
    ].join("\r\n");
  }
  const rows = new Map();
  for (const card of lots) {
    const mark = { foil: " *F*", etched: " *E*" }[finish(card)] || "";
    const line = format === "text-ja" ? deckExportName(card, "arena-ja") : `${deckExportName(card, "arena")}${card.set ? ` (${String(card.set).toUpperCase()})${card.collectorNumber ? ` ${card.collectorNumber}` : ""}` : ""}${mark}`;
    if (line) rows.set(line, (rows.get(line) || 0) + Number(card.quantity));
  }
  return [...rows].map(([line, quantity]) => `${quantity} ${line}`).join("\n");
}
const collectionExportText = () => buildCollectionExportText($("#collectionExportScope").value === "shown" ? collectionShownCards : state.collection, $("#collectionExportFormat").value);
function openCollectionExport() {
  const sum = cards => cards.reduce((total, card) => total + Number(card.quantity || 0), 0), filtered = collectionShownCards.length !== state.collection.length;
  $("#collectionExportScope").innerHTML = `<option value="all">すべて（${sum(state.collection)}枚）</option>${filtered ? `<option value="shown">今の絞り込み結果だけ（${sum(collectionShownCards)}枚）</option>` : ""}`;
  $("#collectionExportStatus").textContent = "";
  renderCollectionExport();
  $("#collectionExportDialog").showModal();
  $("#collectionExportDialog .dialog-card").scrollTop = 0;
}
function renderCollectionExport() {
  const text = collectionExportText(), format = $("#collectionExportFormat").value;
  $("#collectionExportPreview").value = text;
  $("#collectionExportHelp").textContent = {
    csv: "版・言語・Foil・状態・保管場所まで残ります。表計算ソフトで開くときや、このアプリに読み込み直すときに使います。",
    manabox: "ManaBoxと同じ形のCSVです。ManaBoxのCSVを読み込めるほかのアプリに移すときに使います。保管場所は入りません。",
    text: "「4 Lightning Bolt (M10) 146」の形です。言語・状態・保管場所は入りません。",
    "text-ja": "「4 稲妻」の形です。版の違うカードは合計します。",
  }[format];
  $("#downloadCollectionExport").disabled = $("#copyCollectionExport").disabled = !text;
  if (!text) $("#collectionExportStatus").textContent = "書き出すカードがありません";
}
function downloadCollectionExport() {
  const text = collectionExportText(), format = $("#collectionExportFormat").value, csv = !format.startsWith("text");
  if (!text) return;
  const link = document.createElement("a");
  // Excel needs the mark at the start to read Japanese; other apps may take it for part of the first column's name.
  link.href = URL.createObjectURL(new Blob([`${format === "csv" ? "\ufeff" : ""}${text}\n`], { type: csv ? "text/csv;charset=utf-8" : "text/plain;charset=utf-8" }));
  link.download = `mtg-collection-${format === "manabox" ? "manabox-" : ""}${backupFileStamp()}.${csv ? "csv" : "txt"}`;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  $("#collectionExportStatus").textContent = `「${link.download}」としてダウンロードしました`;
  showToast("ダウンロードしました");
}
async function copyCollectionExport() {
  const preview = $("#collectionExportPreview");
  try { await navigator.clipboard.writeText(preview.value); }
  catch {
    preview.focus(); preview.select();
    if (!document.execCommand("copy")) { $("#collectionExportStatus").textContent = "コピーできませんでした。ダウンロードを使ってください"; return; }
  }
  $("#collectionExportStatus").textContent = "コピーしました";
  showToast("コピーしました");
}

function openDeck(id) {
  flushDeckTextSave();
  const deck = state.decks.find(item => item.id === id);
  ensureDeckDates(deck);
  state.editingDeck = structuredClone(deck);
  selectLatestDeckVersion(state.editingDeck);
  $("#deckVersionPanel").open = false;
  $("#deckVersionPanel details").open = false;
  els.deleteDeckButton.hidden = false;
  fillDeckDialog();
}

function deckVersionContent(deck) {
  return structuredClone({ name: deck.name, format: deck.format, memo: deck.memo || "", entries: deck.entries || [] });
}

function ensureDeckVersions(deck) {
  if (!Array.isArray(deck.versions) || !deck.versions.length) {
    deck.versions = [{ number: 1, savedAt: deck.updatedAt || Date.now(), ...deckVersionContent(deck) }];
    deck.activeVersion = 1;
  }
  if (!deck.versions.some(version => version.number === deck.activeVersion)) deck.activeVersion = deck.versions[0].number;
}

function selectLatestDeckVersion(deck) {
  ensureDeckVersions(deck);
  const latest = deck.versions.reduce((a, b) => a.number > b.number ? a : b);
  if (deck.activeVersion === latest.number) return;
  const current = deck.versions.find(version => version.number === deck.activeVersion);
  if (JSON.stringify(deckVersionContent(current)) !== JSON.stringify(deckVersionContent(deck))) current.draft = deckVersionContent(deck);
  Object.assign(deck, deckVersionContent(latest.draft || latest));
  deck.activeVersion = latest.number;
}

function storeDeckVersion(deck, asNew = false) {
  ensureDeckVersions(deck);
  const number = asNew ? Math.max(...deck.versions.map(version => version.number)) + 1 : deck.activeVersion;
  const snapshot = { number, savedAt: Date.now(), ...deckVersionContent(deck) };
  const index = deck.versions.findIndex(version => version.number === number);
  if (index >= 0) deck.versions[index] = snapshot; else deck.versions.push(snapshot);
  deck.activeVersion = number;
}

function renderDeckVersionPicker() {
  const deck = state.editingDeck;
  ensureDeckVersions(deck);
  $("#deckVersionSelect").innerHTML = deck.versions.map(version => `<option value="${version.number}">バージョン ${version.number}：${esc(version.name)}（${formatDeckDate(version.savedAt)}）</option>`).join("");
  $("#deckVersionSelect").value = String(deck.activeVersion);
}

function canMergeDeckFormat(source, target) {
  const format = String(target?.format || "").trim();
  return Boolean(format) && String(source?.format || "").trim() === format;
}

function buildDeckMerge(decks, targetDeck, sourceId) {
  const source = decks.find(deck => deck.id === sourceId);
  if (!source || source.id === targetDeck.id) throw new Error("取り込む別デッキを選んでください");
  if (!canMergeDeckFormat(source, targetDeck)) throw new Error("同じフォーマットのデッキだけ取り込めます");
  const merged = structuredClone(targetDeck);
  const before = structuredClone(targetDeck);
  delete before.mergeUndo;
  ensureDeckVersions(merged);
  const current = merged.versions.find(version => version.number === merged.activeVersion);
  if (JSON.stringify(deckVersionContent(current)) !== JSON.stringify(deckVersionContent(merged))) storeDeckVersion(merged, true);
  const incoming = structuredClone(source);
  ensureDeckVersions(incoming);
  const saved = incoming.versions.find(version => version.number === incoming.activeVersion);
  if (JSON.stringify(deckVersionContent(saved)) !== JSON.stringify(deckVersionContent(incoming))) storeDeckVersion(incoming, true);
  let number = Math.max(...merged.versions.map(version => version.number));
  incoming.versions.forEach(version => merged.versions.push({ ...structuredClone(version), number: ++number }));
  merged.mergeUndo = { target: before, source: structuredClone(source), sourceIndex: decks.findIndex(deck => deck.id === sourceId) };
  merged.updatedAt = Date.now();
  const next = decks.filter(deck => deck.id !== sourceId).map(deck => deck.id === merged.id ? merged : structuredClone(deck));
  if (!next.some(deck => deck.id === merged.id)) next.unshift(merged);
  return { decks: next, deck: merged, added: incoming.versions.length };
}

function buildDeckMergeUndo(decks, targetId) {
  const target = decks.find(deck => deck.id === targetId);
  const backup = target?.mergeUndo;
  if (!backup) throw new Error("元に戻せる統合がありません");
  if (decks.some(deck => deck.id === backup.source.id)) throw new Error("元のデッキと同じIDが存在するため復元できません");
  const restored = structuredClone(backup.target);
  const next = decks.map(deck => deck.id === targetId ? restored : structuredClone(deck));
  next.splice(Math.min(backup.sourceIndex, next.length), 0, structuredClone(backup.source));
  return { decks: next, deck: restored };
}

async function commitDeckMerge(result) {
  // Save the complete transaction before changing the displayed state.
  await appStorage.writeBatch([[KEYS.decks, JSON.stringify(result.decks)]]);
  cancelDeckTextSave();
  state.decks = result.decks;
  state.editingDeck = structuredClone(result.deck);
  fillDeckDialog();
  renderDecks();
}

function renderDeckMergeChoices() {
  const candidates = state.decks.filter(deck => deck.id !== state.editingDeck.id && canMergeDeckFormat(deck, state.editingDeck));
  $("#deckMergeSource").innerHTML = '<option value="">取り込むデッキを選択</option>' + candidates.map(deck => `<option value="${esc(deck.id)}">${esc(deck.name)}（${esc(deck.format)}）</option>`).join("");
  $("#undoDeckMerge").hidden = !state.editingDeck.mergeUndo;
  $("#deckMergePreview").textContent = candidates.length ? "同じフォーマットのデッキを選択できます。取り込んだ元デッキは一覧からまとめられます。カード構成・メモ・保存済みバージョンを引き継ぎます。" : "同じフォーマットの取り込み可能なデッキがありません。";
  $("#mergeDeckButton").disabled = true;
}

function previewDeckMerge() {
  const sourceId = $("#deckMergeSource").value;
  $("#mergeDeckButton").disabled = !sourceId;
  if (!sourceId) { renderDeckMergeChoices(); return; }
  const result = buildDeckMerge(state.decks, state.editingDeck, sourceId);
  const imported = result.deck.versions.slice(-result.added);
  $("#deckMergePreview").textContent = imported.map(version => `バージョン ${version.number}：${version.name} / ${version.entries.filter(entry => entry.section !== "maybe").reduce((sum, entry) => sum + Number(entry.quantity || 0), 0)}枚（候補 ${version.entries.filter(entry => entry.section === "maybe").reduce((sum, entry) => sum + Number(entry.quantity || 0), 0)}枚） / ${version.format}`).join("\n");
}

async function mergeExistingDeck() {
  try {
    applyDeckFormFields();
    const sourceId = $("#deckMergeSource").value;
    const source = state.decks.find(deck => deck.id === sourceId);
    const result = buildDeckMerge(state.decks, state.editingDeck, sourceId);
    if (!confirm(`「${source.name}」の${result.added}バージョンを「${state.editingDeck.name}」に取り込みます。元デッキは一覧からまとまります。直前の統合のみ元に戻せます。よろしいですか？`)) return;
    await commitDeckMerge(result);
    showToast("既存デッキをバージョンとして取り込みました");
  } catch (error) { showToast(`統合できませんでした：${error.message}`); }
}

async function undoDeckMerge() {
  if (!confirm("直前の統合前の状態に戻します。統合後のこのデッキの編集・追加バージョンは取り消され、取り込んだ元デッキが一覧に戻ります。よろしいですか？")) return;
  try {
    await commitDeckMerge(buildDeckMergeUndo(state.decks, state.editingDeck.id));
    showToast("統合前のデッキに戻しました");
  } catch (error) { showToast(`復元できませんでした：${error.message}`); }
}

async function saveNewDeckVersion() {
  applyDeckFormFields();
  storeDeckVersion(state.editingDeck, true);
  await autoSaveEditingDeck();
  renderDeckVersionPicker();
  showToast(`バージョン ${state.editingDeck.activeVersion} として保存しました`);
}

function switchDeckVersion(number) {
  const deck = state.editingDeck;
  const target = deck.versions.find(version => version.number === number);
  if (!target || number === deck.activeVersion) return;
  applyDeckFormFields();
  const current = deck.versions.find(version => version.number === deck.activeVersion);
  if (JSON.stringify(deckVersionContent(deck)) !== JSON.stringify(deckVersionContent(current))) {
    if (!confirm("編集中の内容を現在のバージョンに保存して切り替えますか？別バージョンとして残す場合はキャンセルし、「新バージョンとして保存」を押してください。")) {
      renderDeckVersionPicker();
      return;
    }
    storeDeckVersion(deck);
  }
  cancelDeckTextSave();
  Object.assign(deck, deckVersionContent(target.draft || target));
  deck.activeVersion = number;
  fillDeckDialog();
  autoSaveEditingDeck();
}

function fillDeckDialog() {
  deckOpenGroups.clear();
  $("#deckCompareTarget").value = "";
  if (!els.deckDialog.open) {
    resetDeckTokenPanel();
    $("#deckVersionPanel").open = false;
    $("#deckVersionPanel details").open = false;
  }
  renderDeckVersionPicker();
  renderDeckMergeChoices();
  ensureDeckDates(state.editingDeck);
  els.deckName.value = state.editingDeck.name;
  els.deckFormat.value = state.editingDeck.format;
  setDeckStatusChoice(deckStatus(state.editingDeck));
  $("#deckBrokenNote").hidden = state.editingDeck.broken !== true;
  els.deckDates.textContent = `作成日 ${formatDeckDate(state.editingDeck.createdAt)}・更新日 ${formatDeckDate(state.editingDeck.updatedAt)}`;
  els.deckMemo.value = state.editingDeck.memo || "";
  els.deckCardFilter.value = "";
  els.deckOwnedColor.value = "";
  els.deckOwnedMana.value = "";
  els.deckOwnedType.value = "";
  if (els.deckOwnedFavoritesOnly) els.deckOwnedFavoritesOnly.checked = false;
  els.deckGlobalSearch.value = "";
  els.deckGlobalSearchStatus.textContent = "未所持のカードもデッキに追加できます";
  deckSearchRenderLimit = 50;
  state.deckSearchResults = [];
  state.deckMissingOpen = false;
  renderDeckEditor();
  els.deckDialog.showModal();
}

function deckCardSnapshot(card) {
  return {
    scryfallId: cardScryfallId(card), oracleId: card.oracleId || card.oracle_id || "",
    name: card.name || "", printedName: nameOf(card) || card.printedName || card.printed_name || "",
    set: (card.set || "").toUpperCase(), collectorNumber: card.collectorNumber || card.collector_number || "",
    language: card.language || card.lang || "",
    image: imageOf(card), typeLine: card.typeLine || card.type_line || "",
    manaValue: Number(card.manaValue ?? card.cmc ?? 0), colorIdentity: card.colorIdentity || card.color_identity || card.colors || [],
    layout: card.layout || "",
    // The 仕様 and 状態 chosen for the deck's copies ("foil|SP"); without a look the owned copies decide.
    ...(card.look ? { look: card.look, finish: card.finish, condition: card.condition } : {}),
  };
}

// Deck export: Arena, Arena in Japanese and Magic Online text, and XMage's own .dck file.
// Split cards (and rooms) keep both halves; other two-faced cards use the front face, as both clients do.
function deckExportUsesFullName(card, layout = card?.layout) {
  if (layout) return layout === "split" || layout === "aftermath";
  const faces = String(card?.typeLine || card?.type_line || "").split(/\s*\/\/\s*/).map(face => face.trim());
  if (faces.length < 2) return false;
  if (faces.every(face => /\bRoom\b/.test(face))) return true;
  return faces.every(face => /^((Tribal|Kindred) )?(Instant|Sorcery)\b/.test(face));
}

function deckExportJapaneseName(card) {
  const names = [preferredIndexedJapaneseName(card), card?.jpName, card?.printedName, card?.printed_name]
    .map(normalizeDisplayName).filter(name => name && isJapanese(name));
  return names[0] ? localizeJapaneseFaceNames(names[0]) : "";
}

function deckExportName(card, format, layout = card?.layout) {
  const full = deckExportUsesFullName(card, layout);
  if (format === "arena-ja") {
    const japanese = deckExportJapaneseName(card);
    if (japanese) return full ? japanese : japanese.split(/\s*\/\/\s*/)[0];
  }
  const parts = String(card?.name || "").split(/\s*\/\/\s*/).map(part => part.trim()).filter(Boolean);
  if (!parts.length) return "";
  if (!full || parts.length < 2) return parts[0];
  return format === "mtgo" ? parts.join("/") : parts.join(" // ");
}

// One line per card in deck order; different prints of a card are counted together.
function deckExportLines(entries, section, format) {
  const rows = new Map();
  for (const entry of entries || []) {
    if (entry.section !== section) continue;
    const card = cardForDeckEntry(entry);
    const quantity = Number(entry.quantity || 0);
    if (!card || quantity <= 0) continue;
    const layout = card.layout || entry.card?.layout;
    const name = deckExportName(card, format, layout);
    if (!name) continue;
    const key = card.oracleId || card.oracle_id || deckExportName(card, "arena", layout);
    const row = rows.get(key) || { name, quantity: 0 };
    row.quantity += quantity;
    rows.set(key, row);
  }
  return [...rows.values()].map(row => `${row.quantity} ${row.name}`);
}

// XMage (.dck) matches names in plain ASCII, and older Java on Japanese Windows does not read UTF-8.
function xmageText(value) {
  return String(value || "").replace(/Æ/g, "Ae").replace(/æ/g, "ae").replace(/Φ/g, "Ph").replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/★/g, "*").replace(/†/g, "+").normalize("NFD").replace(/[^\x20-\x7e]/g, "").trim();
}

// One line per print, so the chosen art carries over. XMage looks a card up by name when it lacks the print, so a card
// with no known print still gets a placeholder.
function xmageDeckLines(entries, section) {
  const rows = new Map();
  for (const entry of entries || []) {
    if (entry.section !== section) continue;
    const card = cardForDeckEntry(entry);
    const quantity = Number(entry.quantity || 0);
    if (!card || quantity <= 0) continue;
    const name = xmageText(deckExportName(card, "arena", card.layout || entry.card?.layout));
    if (!name) continue;
    const set = xmageText(card.set).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const number = xmageText(card.collectorNumber || card.collector_number).replace(/[\]:\s]/g, "");
    const key = `[${set && number ? `${set}:${number}` : "XXX:0"}] ${name}`;
    rows.set(key, (rows.get(key) || 0) + quantity);
  }
  return [...rows].map(([key, quantity]) => `${quantity} ${key}`);
}

function buildXmageDeckText(deck) {
  const entries = deck?.entries || [];
  // XMage takes the commander from the sideboard.
  const side = [...(deck?.format === "統率者戦" ? xmageDeckLines(entries, "commander") : []), ...xmageDeckLines(entries, "side")];
  const lines = [...xmageDeckLines(entries, "main"), ...side.map(line => `SB: ${line}`)];
  if (!lines.length) return "";
  const name = String(deck?.name || "").trim();
  return [...(/^[\x20-\x7e]+$/.test(name) ? [`NAME:${name}`] : []), ...lines].join("\n");
}

function buildDeckExportText(deck, format) {
  if (format === "xmage") return buildXmageDeckText(deck);
  const entries = deck?.entries || [];
  const commander = deck?.format === "統率者戦" ? deckExportLines(entries, "commander", format) : [];
  const main = deckExportLines(entries, "main", format);
  const side = deckExportLines(entries, "side", format);
  // Magic Online has no main-deck heading and keeps a commander in the sideboard.
  if (format === "mtgo") {
    const sideboard = [...commander, ...side];
    return [...main, ...(sideboard.length ? ["", "Sideboard", ...sideboard] : [])].join("\n");
  }
  const ja = format === "arena-ja";
  return [
    [ja ? "統率者" : "Commander", commander],
    [ja ? "デッキ" : "Deck", main],
    [ja ? "サイドボード" : "Sideboard", side],
  ].filter(([, lines]) => lines.length).map(([title, lines]) => [title, ...lines].join("\n")).join("\n\n");
}

function deckExportFileName(deck, format = "") {
  const name = String(deck?.name || "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return `${name || "deck"}.${format === "xmage" ? "dck" : "txt"}`;
}

function renderDeckExportPreview() {
  if (!els.deckExportPanel?.open || !state.editingDeck) return;
  const text = buildDeckExportText(state.editingDeck, els.deckExportFormat.value);
  els.deckExportPreview.value = text;
  els.deckExportButton.textContent = els.deckExportMethod.value === "download" ? "ダウンロード" : "コピー";
  els.deckExportButton.disabled = !text;
  els.deckExportStatus.textContent = text ? "" : "メインまたはサイドにカードを追加すると書き出せます";
}

async function runDeckExport() {
  const text = buildDeckExportText(state.editingDeck, els.deckExportFormat.value);
  if (!text) return;
  const label = els.deckExportFormat.selectedOptions[0]?.textContent || "テキスト";
  if (els.deckExportMethod.value === "download") {
    // As plain text, a phone may save the file as .dck.txt, which XMage reads as another format.
    const xmage = els.deckExportFormat.value === "xmage";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([`${text}\n`], { type: xmage ? "application/octet-stream" : "text/plain;charset=utf-8" }));
    link.download = deckExportFileName(state.editingDeck, els.deckExportFormat.value);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    els.deckExportStatus.textContent = `${label}を「${link.download}」としてダウンロードしました`;
    showToast("ダウンロードしました");
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Older browsers: copy from the preview instead.
    els.deckExportPreview.focus();
    els.deckExportPreview.select();
    if (!document.execCommand("copy")) {
      els.deckExportStatus.textContent = "コピーできませんでした。プレビューを長押しして選択・コピーしてください";
      return;
    }
  }
  els.deckExportStatus.textContent = `${label}をコピーしました`;
  showToast("コピーしました");
}

function cardForDeckEntry(entry) {
  return state.collection.find(item => item.id === entry.cardId) || entry.card || null;
}

function ownedQuantityForEntry(entry) {
  const card = cardForDeckEntry(entry);
  const scryfallId = card?.scryfallId || "";
  if (scryfallId) return state.collection.filter(item => item.scryfallId === scryfallId).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  return state.collection.find(item => item.id === entry.cardId)?.quantity || 0;
}

function deckEntryMatchesCard(entry, card) {
  if (!entry || !card) return false;
  const entryCard = cardForDeckEntry(entry);
  if (entry.cardId && card.id && entry.cardId === card.id) return true;
  const entryScryfallId = entryCard?.scryfallId || "";
  const cardScryfallIdValue = card.scryfallId || cardScryfallId(card) || "";
  if (entryScryfallId && cardScryfallIdValue && entryScryfallId === cardScryfallIdValue) return true;
  const entryOracleId = entryCard?.oracleId || entryCard?.oracle_id || "";
  const cardOracleId = card.oracleId || card.oracle_id || "";
  if (entryOracleId && cardOracleId && entryOracleId === cardOracleId) return true;
  const entrySet = String(entryCard?.set || "").toUpperCase();
  const cardSet = String(card.set || "").toUpperCase();
  const entryNumber = String(entryCard?.collectorNumber || entryCard?.collector_number || "");
  const cardNumber = String(card.collectorNumber || card.collector_number || "");
  if (entrySet && cardSet && entryNumber && cardNumber && entrySet === cardSet && entryNumber === cardNumber) return true;
  return false;
}

// The same print, not just the same card: a deck may hold several versions of a card, each with its own count.
// An old entry that names no print falls back to the card.
function deckEntryIsPrint(entry, card) {
  if (!entry || !card) return false;
  const own = cardForDeckEntry(entry), ownId = own?.scryfallId || "", cardId = card.scryfallId ?? cardScryfallId(card);
  if (entry.cardId === card.id) return true;
  if (ownId && cardId) return ownId === cardId;
  const edition = item => item?.set && (item.collectorNumber || item.collector_number) ? `${item.set}/${item.collectorNumber || item.collector_number}`.toLowerCase() : "";
  return edition(own) && edition(card) ? edition(own) === edition(card) : deckEntryMatchesCard(entry, card);
}

// Which decks use a card, read from each deck's latest version (what opening the deck shows). Matching follows
// deckEntryMatchesCard, so another printing of the same card counts. Candidates ("maybe") are not counted as used.
function deckLatestEntries(deck) {
  const versions = Array.isArray(deck?.versions) ? deck.versions : [];
  if (!versions.length) return deck?.entries || [];
  const latest = versions.reduce((a, b) => a.number > b.number ? a : b);
  if (deck.activeVersion === latest.number) return deck.entries || [];
  return (latest.draft || latest).entries || [];
}

function deckUsageForCard(card, decks) {
  if (!card) return [];
  const usage = [];
  (decks || []).forEach(deck => {
    const counts = { commander: 0, main: 0, side: 0, maybe: 0 };
    deckLatestEntries(deck).forEach(entry => {
      if (!deckEntryMatchesCard(entry, card)) return;
      counts[counts[entry.section] == null ? "main" : entry.section] += Number(entry.quantity || 0);
    });
    if (counts.commander + counts.main + counts.side + counts.maybe > 0) usage.push({ deck, counts, used: counts.commander + counts.main + counts.side });
  });
  return usage;
}

function renderCardDeckUsage() {
  const panel = els.cardDeckUsage;
  if (!panel) return;
  const canOpenDeck = !["deck", "scanner"].includes(state.cardDialogMode) && !els.deckDialog.open;
  const usage = canOpenDeck ? deckUsageForCard(state.selectedCard, state.decks) : [];
  panel.hidden = !usage.length;
  els.cardDeckUsageList.replaceChildren(...usage.map(({ deck, counts }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ghost";
    button.dataset.openDeck = deck.id;
    const name = document.createElement("span");
    name.textContent = deck.name || "名称未設定";
    const detail = document.createElement("small");
    detail.textContent = ["commander", "main", "side", "maybe"].filter(section => counts[section] > 0).map(section => `${sectionLabel(section)} ${counts[section]}`).join("・");
    button.append(name, detail);
    return button;
  }));
  if (!usage.length) { els.cardDeckUsageSummary.textContent = ""; return; }
  const used = usage.reduce((sum, item) => sum + item.used, 0);
  els.cardDeckUsageSummary.textContent = `${usage.length}デッキ・使用${used}枚`;
}

function ownedQuantityForDeckCard(card) {
  if (!card) return 0;
  return state.collection
    .filter(item => deckEntryMatchesCard({ cardId: item.id, card: item }, card))
    .reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

function isSameDeckCard(a, b) {
  const aCard = cardForDeckEntry(a);
  const bCard = cardForDeckEntry(b);
  const aScryfallId = aCard?.scryfallId || "";
  const bScryfallId = bCard?.scryfallId || "";
  return aScryfallId && bScryfallId ? aScryfallId === bScryfallId : a.cardId === b.cardId;
}

function deckQuantityForEntry(entry, deck = state.editingDeck) {
  if (!deck?.entries?.length) return 0;
  return deck.entries.filter(item => isDeckBuildSection(item.section) && isSameDeckCard(item, entry)).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

function missingQuantityForEntry(entry, deck = state.editingDeck) {
  return Math.max(0, deckQuantityForEntry(entry, deck) - ownedQuantityForEntry(entry));
}

// What one entry itself lacks: owned copies go to the commander, main deck and side in that order, so a card in both
// main and side does not show the shortage of the two together on each.
function deckEntryShortage(entry, deck = state.editingDeck) {
  if (!isDeckBuildSection(entry.section)) return 0;
  const order = { commander: 0, main: 1, side: 2 }, quantity = Number(entry.quantity || 0);
  const same = (deck?.entries || []).filter(item => isDeckBuildSection(item.section) && isSameDeckCard(item, entry)).sort((a, b) => order[a.section] - order[b.section]);
  const before = same.slice(0, Math.max(0, same.indexOf(entry))).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  return Math.max(0, quantity - Math.max(0, ownedQuantityForEntry(entry) - before));
}

function deckMissingGroups(deck = state.editingDeck) {
  const groups = new Map();
  (deck?.entries || []).filter(entry => isDeckBuildSection(entry.section)).forEach(entry => {
    const card = cardForDeckEntry(entry);
    const key = card?.scryfallId || entry.cardId;
    if (!groups.has(key)) groups.set(key, {
      key,
      entry,
      card,
      required: 0,
      sections: { commander: 0, main: 0, side: 0 },
    });
    const group = groups.get(key);
    group.required += Number(entry.quantity || 0);
    group.sections[entry.section] = (group.sections[entry.section] || 0) + Number(entry.quantity || 0);
  });
  return [...groups.values()].map(group => {
    const owned = ownedQuantityForEntry(group.entry);
    return { ...group, owned, missing: Math.max(0, group.required - owned) };
  }).filter(group => group.missing > 0);
}

function renderDeckMissingList() {
  const groups = deckMissingGroups();
  if (!groups.length) {
    els.deckMissingList.hidden = true;
    els.deckMissingList.innerHTML = "";
    return;
  }
  els.deckMissingList.hidden = false;
  const missingTotal = groups.reduce((sum, group) => sum + group.missing, 0);
  els.deckMissingList.innerHTML = `<button type="button" class="deck-missing-title" aria-expanded="${state.deckMissingOpen}">
      <b>不足カード一覧</b><span>${missingTotal}枚不足・${groups.length}種類 <em>${state.deckMissingOpen ? "▲" : "▼"}</em></span>
    </button>
    <div class="deck-missing-items" ${state.deckMissingOpen ? "" : "hidden"}>
      ${groups.map(group => {
        const card = group.card;
        const sectionText = [
          group.sections.commander ? `統率者 ${group.sections.commander}` : "",
          group.sections.main ? `メイン ${group.sections.main}` : "",
          group.sections.side ? `サイド ${group.sections.side}` : "",
        ].filter(Boolean).join("・");
        return `<button type="button" class="deck-missing-item" data-card-id="${esc(group.entry.cardId)}" data-section="${esc(group.entry.section)}">
          <img ${card ? localizedImageAttrs(card) : ""} src="${esc(card?.image || "")}" alt="" loading="lazy">
          <span class="deck-missing-main"><strong>${esc(card ? nameOf(card) : "削除済みカード")}</strong><small>${esc(card?.set || "")} #${esc(card?.collectorNumber || "")}${sectionText ? ` · ${esc(sectionText)}` : ""}</small></span>
          <span class="deck-missing-count"><b>不足 ${group.missing}</b><small>必要 ${group.required} / 所持 ${group.owned}</small></span>
        </button>`;
      }).join("")}
    </div>`;
  els.deckMissingList.querySelector(".deck-missing-title").addEventListener("click", () => {
    state.deckMissingOpen = !state.deckMissingOpen;
    renderDeckMissingList();
  });
  els.deckMissingList.querySelectorAll(".deck-missing-item").forEach(button => {
    button.addEventListener("click", () => openDeckEntryEditor(button.dataset.cardId, button.dataset.section));
  });
}

function deckTypeLabel(card) {
  const group = deckTypeGroup(card);
  return group.key === "land" ? "土地" :
    group.key === "creature" ? "クリーチャー" :
    group.key === "instant" ? "インスタント" :
    group.key === "sorcery" ? "ソーサリー" :
    group.key === "artifact" ? "アーティファクト" :
    group.key === "enchantment" ? "エンチャント" :
    group.key === "planeswalker" ? "プレインズウォーカー" :
    group.key === "battle" ? "バトル" : "その他";
}

function deckColorLabel(identity) {
  if (!identity.length) return "無色";
  if (identity.length > 1) return "多色";
  return ({ W: "白", U: "青", B: "黒", R: "赤", G: "緑" })[identity[0]] || "その他";
}

function deckStatsForEntries(entries) {
  const stats = {
    total: 0,
    lands: 0,
    nonlands: 0,
    colors: new Map([["白", 0], ["青", 0], ["黒", 0], ["赤", 0], ["緑", 0], ["多色", 0], ["無色", 0]]),
    mana: new Map(["0", "1", "2", "3", "4", "5", "6", "7+"].map(key => [key, 0])),
    types: new Map(["クリーチャー", "インスタント", "ソーサリー", "アーティファクト", "エンチャント", "プレインズウォーカー", "バトル", "土地", "その他"].map(key => [key, 0])),
  };
  entries.forEach(entry => {
    const card = cardForDeckEntry(entry);
    const qty = Number(entry.quantity || 0);
    const type = String(card?.typeLine || card?.type_line || "");
    const isLand = type.includes("Land");
    const identity = card?.colorIdentity || card?.color_identity || card?.colors || [];
    const colorLabel = deckColorLabel(identity);
    const typeLabel = deckTypeLabel(card);
    const manaValue = Math.max(0, Math.floor(Number(card?.manaValue ?? card?.cmc ?? 0)));
    const manaKey = manaValue >= 7 ? "7+" : String(manaValue);
    stats.total += qty;
    if (isLand) stats.lands += qty; else stats.nonlands += qty;
    stats.colors.set(colorLabel, (stats.colors.get(colorLabel) || 0) + qty);
    stats.types.set(typeLabel, (stats.types.get(typeLabel) || 0) + qty);
    if (!isLand) stats.mana.set(manaKey, (stats.mana.get(manaKey) || 0) + qty);
  });
  return stats;
}

function renderStatBars(map, maxValue, className = "") {
  return [...map.entries()].filter(([, value]) => value > 0).map(([label, value]) => {
    const pct = maxValue ? Math.max(6, Math.round((value / maxValue) * 100)) : 0;
    return `<div class="deck-stat-bar ${className}"><span>${esc(label)}</span><b>${value}</b><i style="--w:${pct}%"></i></div>`;
  }).join("") || '<p class="muted">データなし</p>';
}

// Deck reference price from the prices already saved on each card; nothing is fetched, so it is cheap to show.
function unitReferencePriceOf(card) {
  if (!card) return null;
  const selected = selectedPriceEntry(card);
  if (selected) return selected.valueJpy;
  if (!usesUsdFallback()) return null;
  const usd = usdPriceOf(card);
  return usd != null && state.fx.usdJpy ? usd * state.fx.usdJpy : null;
}
// Cards added from search keep a snapshot without condition or finish, so its price key never matches.
// Price them like the deck's ownership check does: from an owned copy of the same printing (same language first).
function priceCardForDeckEntry(entry) {
  const card = cardForDeckEntry(entry);
  if (card?.look && card.scryfallId) {
    // A chosen 仕様 is priced as that 仕様: the owned copy like it, else the snapshot, else an owned copy in another 状態.
    const same = state.collection.filter(item => item.scryfallId === card.scryfallId && (cardFinishKind(item) || "normal") === card.finish);
    const copy = same.find(item => normalizeCardCondition(item.condition) === card.condition);
    const own = { ...card, language: card.language || card.lang || state.defaultCardLanguage };
    return copy || (same.length && unitReferencePriceOf(own) == null ? same[0] : own);
  }
  if (!card?.scryfallId || state.collection.some(item => item.id === entry.cardId)) return card;
  const copies = state.collection.filter(item => item.scryfallId === card.scryfallId);
  if (copies.length) return copies.find(item => !card.language || item.language === card.language) || copies[0];
  // Not owned: price the snapshot as a near-mint, non-foil copy in its language, the same way every time,
  // so a price fetched for it (B-5) is found again by the same key.
  return { ...card, language: card.language || card.lang || state.defaultCardLanguage, condition: card.condition || "NM", finish: card.finish || "normal" };
}
function deckReferencePrice(entries) {
  const price = { total: 0, bySection: { commander: 0, main: 0, side: 0 }, unpriced: 0, unpricedCards: [] };
  for (const entry of entries) {
    if (!isDeckBuildSection(entry.section)) continue;
    const card = priceCardForDeckEntry(entry), unit = unitReferencePriceOf(card), quantity = Number(entry.quantity || 0);
    if (unit == null) { price.unpriced += quantity; price.unpricedCards.push({ card, quantity, section: entry.section, owned: !card?.look && Boolean(card?.scryfallId) && state.collection.some(item => item.scryfallId === card.scryfallId) }); continue; }
    price.bySection[entry.section] += unit * quantity;
    price.total += unit * quantity;
  }
  return price;
}

// Tokens a deck can make, from Scryfall's related-card links. Emblems, dungeons and markers like The Monarch
// count as tokens here; "combo_piece" links to ordinary cards do not.
function tokenPartsOf(card) {
  const parts = (card?.all_parts || []).filter(part => part.name !== card.name && (part.component === "token" || /^(Emblem|Dungeon)\b/.test(part.type_line || "") || part.type_line === "Card"));
  return makesCopyToken(card) ? [...parts, COPY_TOKEN_PART] : parts;
}

// Scryfall doesn't link cards to the blank "Copy" token, so it is added when the rules text makes a token copy
// (myriad, embalm, storm or casualty on a permanent, "create a token that's a copy"). Copies of instants and sorceries aren't tokens.
const COPY_TOKEN_PART = { id: "4e119457-948d-4ef8-8c27-59fa675f766f", name: "Copy", type_line: "Token", component: "token" };
function makesCopyToken(card) {
  const text = [card?.oracle_text, ...(card?.card_faces || []).map(face => face.oracle_text)].filter(Boolean).join("\n");
  return /\btokens? that(?:'s| are) (?:a )?cop(?:y|ies)\b|\bcop(?:y|ies) (?:of (?:it|that \w+) )?becomes? (?:a )?tokens?\b/i.test(text);
}

// A dungeon's own tokens (Treasure, Goblin, Skeleton, The Atropal). Its links to other dungeons and venture cards are left out.
function dungeonTokenParts(detail) {
  return /^Dungeon\b/.test(detail?.type_line || "") ? (detail.all_parts || []).filter(part => part.component === "token") : [];
}

function deckTokenLookup(card) {
  const oracleId = card?.oracleId || card?.oracle_id;
  if (oracleId) return { key: `oracle:${oracleId}`, identifier: { oracle_id: oracleId } };
  const id = card?.scryfallId || "";
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id)) return { key: `id:${id}`, identifier: { id } };
  return card?.name ? { key: `name:${card.name}`, identifier: { name: card.name } } : null;
}

// One row per distinct token. Sources are the deck's cards that make it, most-used tokens first.
function buildDeckTokenList(sources, details) {
  const tokens = new Map();
  sources.forEach(({ name, parts }) => parts.forEach(part => {
    const detail = details.get(part.id);
    const key = detail?.oracle_id || `${part.name}|${part.type_line}`;
    if (!tokens.has(key)) tokens.set(key, { oracleId: detail?.oracle_id || "", name: detail?.name || part.name, typeLine: detail?.type_line || part.type_line || "", power: detail?.power, toughness: detail?.toughness, image: detail?.image_uris?.normal || detail?.card_faces?.[0]?.image_uris?.normal || "", sources: new Set() });
    tokens.get(key).sources.add(name);
  }));
  return [...tokens.values()].map(token => ({ ...token, sources: [...token.sources] })).sort((a, b) => b.sources.length - a.sources.length || a.name.localeCompare(b.name));
}

// Japanese token subtypes, taken by lining up English and Japanese type lines and rules text on Scryfall's Japanese cards.
const TOKEN_JA_WORDS = {Army:"軍団",Aetherborn:"霊基体",Alien:"エイリアン",Ally:"同盟者",Angel:"天使",Ape:"類人猿",Assassin:"暗殺者","Assembly-Worker":"組立作業員",Astartes:"アスタルテス",Aura:"オーラ",Avatar:"アバター",Badger:"アナグマ",Bat:"コウモリ",Bear:"熊",Beast:"ビースト",Berserker:"狂戦士",Bird:"鳥",Blood:"血",Boar:"猪",Cat:"猫",Centaur:"ケンタウルス",Citizen:"市民",Cleric:"クレリック",Clown:"道化師",Clue:"手掛かり",Construct:"構築物",Crab:"カニ",Dalek:"ダーレク",Demon:"デーモン",Detective:"探偵",Devil:"デビル",Dinosaur:"恐竜",Djinn:"ジン",Dog:"犬",Dragon:"ドラゴン",Drake:"ドレイク",Drone:"ドローン",Druid:"ドルイド",Dryad:"ドライアド",Dwarf:"ドワーフ",Egg:"卵",Elder:"エルダー",Eldrazi:"エルドラージ",Elemental:"エレメンタル",Elephant:"象",Elf:"エルフ",Elk:"大鹿",Equipment:"装備品",Faerie:"フェアリー",Fish:"魚",Food:"食物",Fox:"狐",Fractal:"フラクタル",Frog:"カエル",Fungus:"ファンガス",Gargoyle:"ガーゴイル",Germ:"細菌",Giant:"巨人",Glimmer:"光霊",Gnome:"ノーム",Goat:"ヤギ",Goblin:"ゴブリン",God:"神",Gold:"金",Golem:"ゴーレム",Gremlin:"グレムリン",Griffin:"グリフィン",Halfling:"ハーフリング",Hamster:"ハムスター",Harpy:"ハーピー",Hellion:"ヘリオン",Hero:"英雄",Hippo:"カバ",Homunculus:"ホムンクルス",Horror:"ホラー",Horse:"馬",Human:"人間",Hydra:"ハイドラ",Illusion:"イリュージョン",Imp:"インプ",Incubator:"培養器",Inkling:"墨獣",Insect:"昆虫",Jackal:"ジャッカル",Junk:"ジャンク",Kavu:"カヴー",Kithkin:"キスキン",Knight:"騎士",Kobold:"コボルド",Kor:"コー",Kraken:"クラーケン",Leviathan:"リバイアサン",Lhurgoyf:"ルアゴイフ",Lizard:"トカゲ",Manticore:"マンティコア",Map:"地図",Mercenary:"傭兵",Merfolk:"マーフォーク",Minion:"ミニオン",Minotaur:"ミノタウルス",Mite:"ダニ",Monk:"モンク",Monkey:"猿",Moonfolk:"ムーンフォーク",Mouse:"ハツカネズミ",Mutant:"ミュータント",Myr:"マイア",Necron:"ネクロン",Nightmare:"ナイトメア",Ninja:"忍者",Noble:"貴族",Octopus:"タコ",Ogre:"オーガ",Ooze:"ウーズ",Orc:"オーク",Otter:"カワウソ",Ox:"雄牛",Pegasus:"ペガサス",Pest:"邪魔者",Phyrexian:"ファイレクシアン",Pilot:"操縦士",Pirate:"海賊",Plant:"植物",Possum:"フクロネズミ",Powerstone:"パワーストーン",Rabbit:"兎",Raccoon:"アライグマ",Rat:"ネズミ",Rebel:"レベル",Reflection:"反射",Rhino:"サイ",Robot:"ロボット",Rogue:"ならず者",Role:"役割",Salamander:"サラマンダー",Samurai:"侍",Saproling:"苗木",Satyr:"サテュロス",Scarecrow:"カカシ",Scientist:"科学者",Scion:"末裔",Scorpion:"蠍",Scout:"スカウト",Sculpture:"彫像",Serf:"農奴",Serpent:"海蛇",Servo:"霊気装置",Shaman:"シャーマン",Shapeshifter:"多相の戦士",Shard:"破片",Shark:"サメ",Sheep:"羊",Shrine:"祭殿",Skeleton:"スケルトン",Sliver:"スリヴァー",Slug:"ナメクジ",Snail:"カタツムリ",Snake:"蛇",Soldier:"兵士",Spacecraft:"宇宙船",Spawn:"落とし子",Sphinx:"スフィンクス",Spider:"蜘蛛",Spirit:"スピリット",Squid:"イカ",Squirrel:"リス",Survivor:"生存者",Tentacle:"触手",Thopter:"飛行機械",Thrull:"スラル",Toy:"玩具",Treasure:"宝物",Treefolk:"ツリーフォーク",Troll:"トロール",Turtle:"海亀",Undercity:"地下街",Tyranid:"ティラニッド",Vampire:"吸血鬼",Varmint:"匪獣",Vehicle:"機体",Vibranium:"ヴィブラニウム",Villain:"悪人",Wall:"壁",Warlock:"邪術師",Warrior:"戦士",Weird:"奇魔",Whale:"鯨",Wizard:"ウィザード",Wolf:"狼",Worm:"蟲",Wraith:"レイス",Wurm:"ワーム",Zombie:"ゾンビ"};
// Dungeon names are the official Japanese ones (Japanese card text and the Battle for Baldur's Gate mechanics article).
const TOKEN_JA_NAMES = { "The Monarch": "統治者", "The Initiative": "イニシアチブ", "The Ring": "指輪", "Poison Counter": "毒カウンター", "Energy Reserve": "エネルギー", Copy: "コピー",
  "Lost Mine of Phandelver": "ファンデルヴァーの失われた鉱山", "Dungeon of the Mad Mage": "狂える魔道士の迷宮", "Tomb of Annihilation": "魂を喰らう墓", "Undercity // The Initiative": "地下街／イニシアチブ", Undercity: "地下街" };
const TOKEN_JA_TYPES = { Token: "トークン", Creature: "クリーチャー", Artifact: "アーティファクト", Enchantment: "エンチャント", Land: "土地", Legendary: "伝説の", Snow: "氷雪", Dungeon: "ダンジョン" };

// A name that is only known subtypes is translated; a proper name stays in English.
function tokenJapaneseName(name, typeLine = "") {
  if (TOKEN_JA_NAMES[name]) return TOKEN_JA_NAMES[name];
  if (/^Emblem\b/.test(typeLine)) return "紋章";
  const words = String(name || "").split(/\s+/).filter(Boolean);
  return words.length && words.every(word => TOKEN_JA_WORDS[word]) ? words.map(word => TOKEN_JA_WORDS[word]).join("・") : "";
}

function tokenJapaneseType(typeLine) {
  const [types, subtypes = ""] = String(typeLine || "").split(" // ")[0].split(/\s+—\s+/);
  const typeWords = types.split(/\s+/).filter(Boolean), subWords = subtypes.split(/\s+/).filter(Boolean);
  if (!typeWords.length || !typeWords.every(word => TOKEN_JA_TYPES[word]) || !subWords.every(word => TOKEN_JA_WORDS[word])) return "";
  const translated = typeWords.map(word => TOKEN_JA_TYPES[word]);
  // Scryfall writes both "Legendary Token Creature" and "Token Legendary Creature"; Japanese puts 伝説の first either way.
  const legendary = translated.includes("伝説の") ? translated.splice(translated.indexOf("伝説の"), 1)[0] : "";
  return legendary + translated.join("・") + (subWords.length ? ` — ${subWords.map(word => TOKEN_JA_WORDS[word]).join("・")}` : "");
}

// Scryfall holds few Japanese tokens, and they carry no Japanese name, so this picks an image per token: sharpest scan first.
function japaneseTokenImages(cards) {
  const images = new Map();
  (cards || []).forEach(card => {
    const image = card.image_uris?.normal || card.card_faces?.[0]?.image_uris?.normal;
    if (card.lang !== "ja" || !image || !card.oracle_id) return;
    const current = images.get(card.oracle_id);
    if (!current || (card.image_status === "highres_scan" && !current.highres)) images.set(card.oracle_id, { image, highres: card.image_status === "highres_scan" });
  });
  return images;
}

const deckTokenPartsCache = new Map(), deckTokenDetailCache = new Map();
const DECK_TOKEN_LANGUAGE_KEY = "mtg-pocket.deckTokenLanguage.v1";
let deckTokenRequest = 0, deckTokenTimer = 0, deckTokenJaImages = null, deckTokenRows = [], deckTokenUnchecked = 0;
let deckTokenLanguage = appStorage.getItem(DECK_TOKEN_LANGUAGE_KEY) === "en" ? "en" : "ja";

// One request covers every Japanese token, so it is asked once. A failure leaves English images and asks again next time.
async function loadJapaneseTokenImages() {
  if (deckTokenJaImages) return;
  const result = await fetchAllScryfallSearch("lang:ja include:extras (t:token or t:emblem or t:dungeon or t:card)");
  if (result.ok) deckTokenJaImages = japaneseTokenImages(result.data.data);
}

async function fetchDeckTokenChunks(identifiers, onCard) {
  for (let index = 0; index < identifiers.length; index += 75) {
    if (index) await new Promise(resolve => setTimeout(resolve, 100));
    const response = await fetchScryfallCollection(identifiers.slice(index, index + 75));
    if (!response.ok) throw new Error(`Scryfall ${response.status}`);
    ((await response.json()).data || []).forEach(onCard);
  }
}

async function refreshDeckTokens() {
  const panel = els.deckTokenPanel, deck = state.editingDeck;
  if (!panel?.open || !deck) return;
  const request = ++deckTokenRequest;
  const lookups = new Map();
  deck.entries.filter(entry => isDeckBuildSection(entry.section)).forEach(entry => {
    const card = cardForDeckEntry(entry), lookup = deckTokenLookup(card);
    if (lookup && !lookups.has(lookup.key)) lookups.set(lookup.key, { ...lookup, name: nameOf(card) || card.name });
  });
  const missing = [...lookups.values()].filter(lookup => !deckTokenPartsCache.has(lookup.key));
  try {
    if (missing.length) {
      els.deckTokenStatus.textContent = "トークンを確認中…";
      els.deckTokenStatus.hidden = false;
      await fetchDeckTokenChunks(missing.map(lookup => lookup.identifier), card => {
        const parts = tokenPartsOf(card);
        [`oracle:${card.oracle_id}`, `id:${card.id}`, `name:${card.name}`].forEach(key => deckTokenPartsCache.set(key, parts));
      });
    }
    const sources = [...lookups.values()].map(lookup => ({ name: lookup.name, parts: deckTokenPartsCache.get(lookup.key) || [] }));
    const fetchDetails = parts => fetchDeckTokenChunks([...new Set(parts.map(part => part.id))].filter(id => !deckTokenDetailCache.has(id)).map(id => ({ id })), card => deckTokenDetailCache.set(card.id, card));
    await fetchDetails(sources.flatMap(source => source.parts));
    // Then the tokens the deck's dungeons make, credited to the dungeon.
    const dungeons = new Map();
    sources.flatMap(source => source.parts).forEach(part => {
      const detail = deckTokenDetailCache.get(part.id), parts = dungeonTokenParts(detail);
      if (parts.length && !dungeons.has(detail.name)) dungeons.set(detail.name, { name: detail.name, parts, dungeon: true });
    });
    await fetchDetails([...dungeons.values()].flatMap(source => source.parts));
    sources.push(...dungeons.values());
    await loadJapaneseTokenImages();
    if (request !== deckTokenRequest) return;
    deckTokenUnchecked = [...lookups.keys()].filter(key => !deckTokenPartsCache.has(key)).length;
    deckTokenRows = buildDeckTokenList(sources, deckTokenDetailCache);
    renderDeckTokens();
  } catch {
    if (request !== deckTokenRequest) return;
    els.deckTokenStatus.textContent = navigator.onLine ? "トークンを取得できませんでした。閉じて開き直すと再度確認します。" : "オフラインのためトークンを確認できません。";
    els.deckTokenStatus.hidden = false;
  }
}

function renderDeckTokens() {
  const tokens = deckTokenRows;
  const japanese = tokens.filter(token => deckTokenJaImages?.has(token.oracleId)).length;
  const japaneseNames = tokens.filter(token => tokenJapaneseName(token.name, token.typeLine)).length;
  els.deckTokenCount.textContent = tokens.length ? `${tokens.length}種` : "";
  els.deckTokenLanguage.hidden = !japanese && !japaneseNames;
  els.deckTokenLanguage.querySelectorAll("button").forEach(button => {
    const active = button.dataset.tokenLanguage === deckTokenLanguage;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active);
  });
  const notes = [
    tokens.length ? "" : "このデッキで使うトークンは見つかりませんでした。",
    deckTokenUnchecked ? `${deckTokenUnchecked}種類のカードは確認できませんでした。` : "",
    !tokens.length ? "" : !deckTokenJaImages ? "日本語版を確認できなかったため、英語版で表示しています。" : `日本語版の画像があるのは${tokens.length}種中${japanese}種です。`,
  ].filter(Boolean);
  els.deckTokenStatus.textContent = notes.join("");
  els.deckTokenStatus.hidden = !notes.length;
  const japaneseOn = deckTokenLanguage === "ja";
  els.deckTokenList.innerHTML = tokens.map((token, index) => {
    const stats = token.power != null ? `${token.power}/${token.toughness}` : "";
    const image = deckTokenImage(token);
    const name = japaneseOn && tokenJapaneseName(token.name, token.typeLine) || token.name;
    // Dungeon names are the only sources that aren't the deck's own (already localized) card names.
    const sources = token.sources.map(source => japaneseOn && TOKEN_JA_NAMES[source] || source);
    return `<li${image ? ` data-token-index="${index}"` : ""}>${image ? `<button type="button" class="deck-token-image" aria-label="${esc(name)}の画像を拡大"><img src="${esc(image)}" alt="" loading="lazy"></button>` : ""}<div><b>${esc(name)}${stats ? ` <span>${esc(stats)}</span>` : ""}</b><small>${esc(token.typeLine === "Card" ? "補助カード" : japaneseOn && /^Emblem\b/.test(token.typeLine) ? token.name.replace(/ Emblem$/, "") : japaneseOn && tokenJapaneseType(token.typeLine) || token.typeLine)}</small><small>${esc(sources.join("、"))}</small></div></li>`;
  }).join("");
}

function deckTokenImage(token) {
  return (deckTokenLanguage === "ja" && deckTokenJaImages?.get(token.oracleId)?.image) || token.image;
}

// Tapping a token shows its image large; Scryfall's "large" size is sharper than the list's "normal".
function openTokenImage(index) {
  const token = deckTokenRows[index], image = token && deckTokenImage(token);
  if (!image) return;
  const dialog = $("#tokenImageDialog"), large = $("#tokenImageLarge");
  large.src = image.replace("/normal/", "/large/");
  large.onerror = () => { large.onerror = null; large.src = image; };
  $("#tokenImageCaption").textContent = deckTokenLanguage === "ja" && tokenJapaneseName(token.name, token.typeLine) || token.name;
  dialog.showModal();
}

function resetDeckTokenPanel() {
  ++deckTokenRequest;
  els.deckTokenPanel.open = false;
  deckTokenRows = [];
  els.deckTokenCount.textContent = "";
  els.deckTokenLanguage.hidden = true;
  els.deckTokenStatus.hidden = true;
  els.deckTokenList.replaceChildren();
}

// 禁止カードリスト (deck tab) and the 禁止／使用不可 marks in the deck editor. Scryfall says what is banned and legal
// now; mtg-ban-list.js (scripts/update-ban-list.mjs) adds since when, and Middle School, which Scryfall doesn't know.
// カジュアル has no ban list, so it has no key here.
const BAN_LIST = window.MTG_BAN_LIST || { checkedAt: "", dates: {}, middleSchool: { banned: [], extraCards: [] } };
const FORMAT_LEGALITY_KEYS = { "統率者戦": "commander", "スタンダード": "standard", "パイオニア": "pioneer", "モダン": "modern", "レガシー": "legacy", "プレモダン": "premodern", "ミドルスクール": "middleschool", "パウパー": "pauper" };
const MIDDLE_SCHOOL_BANNED = new Set(BAN_LIST.middleSchool.banned);
const MIDDLE_SCHOOL_EXTRA = new Set(BAN_LIST.middleSchool.extraCards);
const BAN_REASON_GROUPS = { sticker: "ステッカー・アトラクション関連", conspiracy: "「策略」カード", offensive: "文化的に不適切とされたカード", ante: "アンティ（賭け）のカード" };

// "banned", "not_legal", "legal", or "" when unknown: an unknown card is never marked.
function cardFormatStatus(name, legalities, formatKey) {
  if (!formatKey || !legalities) return "";
  if (formatKey === "middleschool") {
    if (MIDDLE_SCHOOL_BANNED.has(name)) return "banned";
    // Middle School plays Premodern's sets plus a few more, with its own ban list.
    if (["legal", "banned"].includes(legalities.premodern) || MIDDLE_SCHOOL_EXTRA.has(name)) return "legal";
    return legalities.premodern ? "not_legal" : "";
  }
  const value = legalities[formatKey];
  return value === "restricted" ? "legal" : ["legal", "banned", "not_legal"].includes(value) ? value : "";
}
function banMonthText(month) {
  const [year, number] = String(month || "").split("-");
  return year && number ? `${year}年${Number(number)}月` : "";
}
function banSinceText(formatKey, name) {
  return banMonthText(BAN_LIST.dates[formatKey]?.[name]?.[0]);
}
// Newest first; the special groups (dozens of sticker or Conspiracy cards) go last; cards without a known date before them.
function banListGroups(rows, formatKey) {
  const groups = new Map(), dates = BAN_LIST.dates[formatKey] || {};
  for (const row of rows) {
    const [month = "", reason = ""] = dates[row.name] || [];
    const key = reason || month || "unknown";
    if (!groups.has(key)) {
      const since = banMonthText(month);
      const unknown = formatKey === "premodern" ? "2018年6月より前（時期の記録なし）" : formatKey === "middleschool" ? "禁止時期の公表なし" : "禁止時期を未登録";
      groups.set(key, { key, month, reason, label: reason ? `${BAN_REASON_GROUPS[reason] || reason}${since ? `（${since}〜）` : ""}` : since ? `${since}〜` : unknown, rows: [] });
    }
    groups.get(key).rows.push(row);
  }
  const rank = group => group.reason ? 2 : group.month ? 0 : 1;
  return [...groups.values()].sort((a, b) => rank(a) - rank(b) || b.month.localeCompare(a.month))
    .map(group => ({ ...group, rows: group.rows.sort((a, b) => a.name.localeCompare(b.name)) }));
}
function banListRows(english, japanese) {
  const japaneseByOracle = new Map();
  for (const card of japanese) if (card.lang === "ja" && !japaneseByOracle.has(card.oracle_id)) japaneseByOracle.set(card.oracle_id, card);
  const seen = new Set();
  return english.filter(card => card.oracle_id && !seen.has(card.oracle_id) && seen.add(card.oracle_id)).map(card => {
    const ja = japaneseByOracle.get(card.oracle_id);
    const front = value => value?.image_uris?.normal || value?.card_faces?.[0]?.image_uris?.normal || "";
    return {
      oracleId: card.oracle_id, name: card.name, jaName: ja?.printed_name || ja?.card_faces?.map(face => face.printed_name).filter(Boolean).join(" // ") || "",
      set: String(card.set || "").toLowerCase(), number: String(card.collector_number || ""), id: card.id, jaId: ja?.id || "", image: front(card),
      jaSet: ja?.set || "", jaNumber: ja?.collector_number || "",
      jaImage: ja && !["placeholder", "missing"].includes(ja.image_status) ? front(ja) : "",
    };
  });
}

// One saved list per format for a day, under its own key, which backups do not include.
const BAN_LIST_CACHE_KEY = "mtg-pocket.banListCache.v1";
const BAN_LIST_CACHE_MS = 24 * 60 * 60 * 1000;
const banListView = { format: "", lists: null, loading: new Set() };
function banListName(row) {
  return row.jaName || preferredIndexedJapaneseName({ oracle_id: row.oracleId, name: row.name }) || row.name;
}
function banListQuery(formatKey) {
  return formatKey === "middleschool" ? `(${BAN_LIST.middleSchool.banned.map(name => `!"${name}"`).join(" or ")})` : `banned:${formatKey}`;
}
function banListTile(row) {
  const name = banListName(row);
  const lookup = row.jaId && !row.jaImage ? `data-japanese-image="${esc(JSON.stringify({ set: row.jaSet, number: row.jaNumber, oracleId: row.oracleId, language: "ja", face: 0, fallbackUrl: row.image }))}"` : "";
  return `<button type="button" class="set-card reserved-list-card" data-ban-card="${esc(row.jaId || row.id)}" aria-label="${esc(name)}の詳細を開く"><span class="set-card-image"><img ${lookup} src="${esc(row.jaImage || row.image)}" alt="${esc(name)}" loading="lazy" decoding="async"></span><span class="reserved-list-name">${esc(name)}</span></button>`;
}
function renderBanList(message = "") {
  const format = banListView.format, formatKey = FORMAT_LEGALITY_KEYS[format];
  const saved = banListView.lists?.[formatKey], rows = saved?.rows || [];
  const query = normalizeCardName($("#banListQuery").value || "");
  const matches = query ? rows.filter(row => [row.name, banListName(row)].some(name => normalizeCardName(name).includes(query))) : rows;
  $("#banListStatus").textContent = message || (saved ? `${format}の禁止カード ${rows.length}種${query ? `・該当 ${matches.length}種` : ""}` : "");
  $("#banListSource").textContent = formatKey === "middleschool" ? "ミドルスクールはEternal Central（2023年5月1日版）の禁止リストです。" : formatKey === "premodern" ? "プレモダンの禁止時期は公式サイトの告知によります。" : "禁止時期は公式告知をまとめたMTG Wikiの年表によります。解除後に再び禁止されたカードは、今の禁止が始まった時期です。";
  $("#banListGroups").innerHTML = banListGroups(matches, formatKey).map(group => `<details class="reserved-list-set ban-list-group" data-ban-group="${esc(group.key)}"${group.reason && !query ? "" : " open"}><summary><span>${esc(group.label)}</span><small>${group.rows.length}種</small></summary><div class="set-card-grid reserved-list-grid">${group.rows.map(banListTile).join("")}</div></details>`).join("") || (saved && query ? '<p class="muted">該当するカードはありません。</p>' : "");
}
async function loadBanList(format, force = false) {
  const formatKey = FORMAT_LEGALITY_KEYS[format];
  banListView.format = format;
  if (!banListView.lists) {
    try { banListView.lists = JSON.parse(appStorage.getItem(BAN_LIST_CACHE_KEY) || "null"); } catch {}
    if (!banListView.lists || typeof banListView.lists !== "object") banListView.lists = {};
  }
  const saved = banListView.lists[formatKey];
  $("#retryBanList").hidden = true;
  if (saved && !force && Date.now() - saved.fetchedAt < BAN_LIST_CACHE_MS) { renderBanList(); return; }
  renderBanList(saved ? "" : "Scryfallから禁止カードを取得中…");
  if (banListView.loading.has(formatKey)) return;
  banListView.loading.add(formatKey);
  try {
    const query = banListQuery(formatKey);
    const [english, japanese] = await Promise.all([
      fetchAllScryfallSearch(`${query} lang:en`, { unique: "cards" }),
      fetchAllScryfallSearch(`${query} lang:ja`, { unique: "cards" }),
    ]);
    if (english.ok) {
      // !"Flash" also finds other cards with a face of that name, so Middle School keeps only the listed names.
      const cards = formatKey === "middleschool" ? english.data.data.filter(card => MIDDLE_SCHOOL_BANNED.has(card.name)) : english.data.data;
      banListView.lists[formatKey] = { fetchedAt: Date.now(), rows: banListRows(cards, japanese.ok ? japanese.data.data : []) };
      appStorage.setItem(BAN_LIST_CACHE_KEY, JSON.stringify(banListView.lists));
    }
    // Another format may have been picked meanwhile.
    if (banListView.format !== format) return;
    if (english.ok) renderBanList();
    else {
      renderBanList(saved ? "最新の一覧を取得できなかったため、保存済みの一覧を表示しています。" : "禁止カードを取得できませんでした。時間をおいて「再取得」を押してください。");
      $("#retryBanList").hidden = false;
    }
  } finally {
    banListView.loading.delete(formatKey);
  }
}
function openBanList() {
  const select = $("#banListFormat"), formats = Object.keys(FORMAT_LEGALITY_KEYS);
  if (!select.options.length) select.innerHTML = formats.map(format => `<option>${esc(format)}</option>`).join("");
  select.value = banListView.format || (formats.includes(state.deckFormatFilter) ? state.deckFormatFilter : "スタンダード");
  $("#banListQuery").value = "";
  $("#banListDialog").showModal();
  $("#banListDialog .dialog-card").scrollTop = 0;
  $("#banListTop").hidden = true;
  loadBanList(select.value);
}

// 画像 or カード名 for the Game Changer, land denial and extra turn lists; one choice for all three, kept on this device.
const CARD_LIST_VIEW_KEY = "mtg-pocket.cardListView.v1";
let cardListView = appStorage.getItem(CARD_LIST_VIEW_KEY) === "name" ? "name" : "image";
function cardListTiles(rows) {
  if (cardListView === "image") return `<div class="set-card-grid reserved-list-grid">${rows.map(banListTile).join("")}</div>`;
  return `<div class="card-name-list">${rows.map(row => { const name = banListName(row); return `<button type="button" data-ban-card="${esc(row.jaId || row.id)}" aria-label="${esc(name)}の詳細を開く"><span>${esc(name)}</span>${name === row.name ? "" : `<small>${esc(row.name)}</small>`}</button>`; }).join("")}</div>`;
}
function paintCardListView() {
  document.querySelectorAll("[data-card-list-view]").forEach(button => {
    const active = button.dataset.cardListView === cardListView;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

// ゲームチェンジャーリスト (統率者戦). Scryfall says which cards are on the list now; the categories are the official
// table of 2026-12-14. A card added later shows under 「カテゴリー未登録」 until it is entered here.
const GAME_CHANGER_DATE = "2026年12月14日";
const GAME_CHANGER_CATEGORIES = [
  ["妨害", ["Aura Shards", "Braids, Cabal Minion", "Cyclonic Rift", "Drannith Magistrate", "Farewell", "Fierce Guardianship", "Force of Will", "Glacial Chasm", "Grand Arbiter Augustin IV", "Humility", "Narset, Parter of Veils", "Notion Thief", "Opposition Agent", "Orcish Bowmasters", "Teferi's Protection", "Tergrid, God of Fright", "The Tabernacle at Pendrell Vale"]],
  ["チューター", ["Crop Rotation", "Demonic Consultation", "Demonic Tutor", "Enlightened Tutor", "Entomb", "Gamble", "Gifts Ungiven", "Imperial Seal", "Intuition", "Mystical Tutor", "Natural Order", "Survival of the Fittest", "Tainted Pact", "Vampiric Tutor", "Worldly Tutor"]],
  ["リソース・アドバンテージ", ["Bolas's Citadel", "Field of the Dead", "Griselbrand", "Jeska's Will", "Mana Drain", "Necropotence", "Rhystic Study", "Seedborn Muse", "Smothering Tithe", "Sylvan Primordial", "The One Ring"]],
  ["パーマネント・ファストマナ", ["Ancient Tomb", "Chrome Mox", "Gaea's Cradle", "Gemstone Caverns", "Grim Monolith", "Lion's Eye Diamond", "Mana Vault", "Mishra's Workshop", "Mox Amber", "Mox Diamond", "Mox Opal", "Serra's Sanctum"]],
  ["コンボパーツ", ["Ad Nauseam", "Displacer Kitten", "Thassa's Oracle", "Underworld Breach"]],
];
function gameChangerGroups(rows) {
  const front = row => row.name.split(" // ")[0];
  const known = new Set(GAME_CHANGER_CATEGORIES.flatMap(([, names]) => names));
  return [...GAME_CHANGER_CATEGORIES.map(([label, names]) => ({ label, rows: names.map(name => rows.find(row => front(row) === name)).filter(Boolean) })),
    { label: "カテゴリー未登録", rows: rows.filter(row => !known.has(front(row))) }].filter(group => group.rows.length);
}

const GAME_CHANGER_FAST_MANA = "パーマネント・ファストマナ";
// The category of a Game Changer, or "" for any other card. rows: Scryfall's current list, null until it is loaded;
// until then the official table alone decides.
function gameChangerCategory(card, rows) {
  const front = value => String(value || "").split(" // ")[0];
  const oracleId = card?.oracleId || card?.oracle_id || "";
  const row = rows?.find(row => (oracleId && row.oracleId === oracleId) || (card?.name && front(row.name) === front(card.name)));
  const name = front(row?.name || card?.name);
  const category = GAME_CHANGER_CATEGORIES.find(([, names]) => names.includes(name))?.[0] || "";
  return rows ? (row ? category || "カテゴリー未登録" : "") : category;
}

const GAME_CHANGER_CACHE_KEY = "mtg-pocket.gameChangerCache.v1";
let gameChangerList = null, gameChangersLoading = false;
function renderGameChangers(message = "") {
  const rows = gameChangerList?.rows || [];
  const query = normalizeCardName($("#gameChangerQuery").value || "");
  const matches = query ? rows.filter(row => [row.name, banListName(row)].some(name => normalizeCardName(name).includes(query))) : rows;
  $("#gameChangerStatus").textContent = message || (gameChangerList ? `統率者戦のゲームチェンジャー ${rows.length}種${query ? `・該当 ${matches.length}種` : ""}` : "");
  $("#gameChangerGroups").innerHTML = gameChangerGroups(matches).map(group => `<details class="reserved-list-set ban-list-group" open><summary><span>${esc(group.label)}</span><small>${group.rows.length}種</small></summary>${cardListTiles(group.rows)}</details>`).join("") || (gameChangerList && query ? '<p class="muted">該当するカードはありません。</p>' : "");
}
function savedGameChangers() {
  if (!gameChangerList) {
    try { gameChangerList = JSON.parse(appStorage.getItem(GAME_CHANGER_CACHE_KEY) || "null"); } catch {}
    if (!Array.isArray(gameChangerList?.rows)) gameChangerList = null;
  }
  return gameChangerList;
}
// For the marks in a Commander deck: a day-old list is fetched again, at most once a minute when that fails.
let gameChangersAskedAt = 0;
async function refreshDeckGameChangers() {
  const now = Date.now();
  if (now - (savedGameChangers()?.fetchedAt || 0) < BAN_LIST_CACHE_MS || now - gameChangersAskedAt < DECK_LEGALITY_RETRY_MS) return;
  gameChangersAskedAt = now;
  await loadGameChangers();
  if (state.editingDeck) paintDeckLegality();
}
async function loadGameChangers(force = false) {
  savedGameChangers();
  $("#retryGameChangers").hidden = true;
  if (gameChangerList && !force && Date.now() - gameChangerList.fetchedAt < BAN_LIST_CACHE_MS) { renderGameChangers(); return; }
  renderGameChangers(gameChangerList ? "" : "Scryfallからゲームチェンジャーを取得中…");
  if (gameChangersLoading) return;
  gameChangersLoading = true;
  try {
    const [english, japanese] = await Promise.all(["en", "ja"].map(lang => fetchAllScryfallSearch(`is:gamechanger lang:${lang}`, { unique: "cards" })));
    if (english.ok) {
      gameChangerList = { fetchedAt: Date.now(), rows: banListRows(english.data.data, japanese.ok ? japanese.data.data : []) };
      appStorage.setItem(GAME_CHANGER_CACHE_KEY, JSON.stringify(gameChangerList));
      renderGameChangers();
    } else {
      renderGameChangers(gameChangerList ? "最新の一覧を取得できなかったため、保存済みの一覧を表示しています。" : "ゲームチェンジャーを取得できませんでした。時間をおいて「再取得」を押してください。");
      $("#retryGameChangers").hidden = false;
    }
  } finally {
    gameChangersLoading = false;
  }
}
function openGameChangers() {
  $("#gameChangerQuery").value = "";
  $("#gameChangerSource").textContent = `カテゴリー分けは${GAME_CHANGER_DATE}更新の公式リストによります。対象のカードはScryfallの最新データです。`;
  $("#gameChangerDialog").showModal();
  $("#gameChangerDialog .dialog-card").scrollTop = 0;
  $("#gameChangerTop").hidden = true;
  loadGameChangers();
}

// ブラケット目安 (統率者戦). The conditions are the official ones of 2026-12-14; the combos and card lists come from
// mtg-bracket.js (scripts/update-bracket-data.mjs). Only what cards alone can show: the lowest bracket they fit.
const BRACKET_DATA = window.MTG_BRACKET || { checkedAt: "", cards: [], combos: [], landDenial: [], extraTurns: [] };
const BRACKET_EFFECTS = { W: "勝敗が決まる", Y: "引き分け", T: "無限ターン", M: "無限マナ", D: "無限ダメージ", B: "無限戦闘", K: "無限トークン", R: "無限ドロー", L: "無限切削", G: "無限ライフ", X: "ロック" };
function bracketEffectText(codes) {
  return [...String(codes || "")].map(code => BRACKET_EFFECTS[code]).filter(Boolean).join("・") || "その他の無限ループなど";
}
// cards: [{ oracleId, name (English), label, commander, category (Game Changer) }] of the main deck and command zone.
// reasons raise the bracket; checks cannot be decided from the cards, level says what they would mean.
function bracketEstimate(cards, data = BRACKET_DATA) {
  const front = value => String(value || "").split(" // ")[0];
  const byId = new Map(), byName = new Map();
  for (const card of cards) { if (card.oracleId) byId.set(card.oracleId, card); if (card.name) byName.set(front(card.name), card); }
  const inDeck = (oracleId, name) => byId.get(oracleId) || (byName.get(front(name))?.oracleId ? null : byName.get(front(name))) || null;
  const listed = rows => rows.map(row => ({ row, card: inDeck(row.oracleId, row.name) })).filter(item => item.card);
  const labels = items => items.map(item => item.card.label).join("、");
  const reasons = [], checks = [];
  const changers = [...new Map(cards.filter(card => card.category).map(card => [card.oracleId || card.name, card])).values()];
  const fast = changers.filter(card => card.category === GAME_CHANGER_FAST_MANA).length;
  if (changers.length) reasons.push({ level: changers.length > 6 || fast > 3 ? 5 : changers.length > 3 || fast ? 4 : 3,
    title: `ゲームチェンジャー ${changers.length}種${fast ? `（うちファストマナ ${fast}種）` : ""}`, detail: changers.map(card => card.label).join("、") });
  const denial = listed(data.landDenial), denialSure = denial.filter(item => !item.row.walker), denialWalkers = denial.filter(item => item.row.walker);
  if (denialSure.length) reasons.push({ level: 5, title: `大量土地破壊 ${denialSure.length}種`, detail: labels(denialSure) });
  if (denialWalkers.length) checks.push({ level: 5, title: "大量土地破壊になる能力", detail: `${labels(denialWalkers)}（土地を狙って使うつもりなら5）` });
  const turns = listed(data.extraTurns), turnsSure = turns.filter(item => !item.row.walker), turnWalkers = turns.filter(item => item.row.walker);
  if (turnsSure.length > 1) reasons.push({ level: 4, title: `追加ターン ${turnsSure.length}種`, detail: labels(turnsSure) });
  else if (turnsSure.length) checks.push({ level: 4, title: "追加ターン 1種", detail: `${labels(turnsSure)}（1枚だけなら問題なし。使い回すつもりなら4以上）` });
  if (turnWalkers.length) checks.push({ level: 4, title: "追加ターンを得る能力", detail: `${labels(turnWalkers)}（何度も得るつもりなら4以上）` });
  for (const [a, b, sure, effects, id, commander = 0] of data.combos) {
    const first = inDeck(...data.cards[a]), second = first && inDeck(...data.cards[b]);
    if (!second || ((commander & 1) && !first.commander) || ((commander & 2) && !second.commander)) continue;
    (sure ? reasons : checks).push({ level: 4, combo: id, title: sure ? "2枚コンボ" : "条件付きの2枚コンボ", detail: `${first.label} ＋ ${second.label}（${bracketEffectText(effects)}）` });
  }
  reasons.sort((a, b) => b.level - a.level);
  const level = reasons[0]?.level || 0;
  // One extra-turn card is fine as it is, so it does not suggest a higher bracket in the heading.
  const possible = Math.max(0, ...checks.filter(item => item.combo).map(item => item.level));
  return { level, label: level === 5 ? "5" : level ? `${level}以上` : "1〜2", possible: possible > level ? possible : 0, reasons, checks };
}
function paintDeckBracket(deck, changerRows) {
  const panel = $("#deckBracket"), cards = [];
  if (isCommanderDeck(deck)) for (const entry of deck.entries) {
    const card = ["commander", "main"].includes(entry.section) && cardForDeckEntry(entry);
    if (!card) continue;
    const name = deckLegalityName(card), usable = !["banned", "not_legal"].includes(deckCardStatus(card, deck.format));
    cards.push({ oracleId: card.oracleId || card.oracle_id || "", name, label: nameOf(card), commander: entry.section === "commander", category: usable ? gameChangerCategory({ ...card, name }, changerRows) : "" });
  }
  panel.hidden = !cards.length;
  bracketListView.deckCombos = new Set();
  if (!cards.length) return;
  const result = bracketEstimate(cards);
  bracketListView.deckCombos = new Set([...result.reasons, ...result.checks].map(item => item.combo).filter(Boolean));
  $("#deckBracketTitle").textContent = `ブラケット目安：${result.label}`;
  $("#deckBracketMore").textContent = result.possible ? `${result.possible}以上の可能性あり` : "理由";
  const row = (item, badge) => {
    const text = `<strong>${esc(item.title)}</strong><small>${esc(item.detail)}</small>`;
    return `<li><b>${badge}</b>${item.combo ? `<a href="https://commanderspellbook.com/combo/${encodeURIComponent(item.combo)}/" target="_blank" rel="noopener noreferrer">${text}</a>` : `<span>${text}</span>`}</li>`;
  };
  $("#deckBracketReasons").innerHTML = result.reasons.map(item => row(item, item.level === 5 ? "5" : `${item.level}以上`)).join("");
  $("#deckBracketNone").hidden = Boolean(result.level);
  $("#deckBracketChecks").innerHTML = result.checks.map(item => row(item, "要確認")).join("");
  $("#deckBracketCheckTitle").hidden = !result.checks.length;
}

// The card lists behind the estimate.
const BRACKET_LISTS = {
  combos: { title: "2枚コンボ一覧", note: "統率者戦で使える2枚コンボです。タップすると、Commander Spellbook（英語）で手順を確認できます。「無限」には、ほぼ無限のものも含みます。" },
  landDenial: { title: "大量土地破壊のカード一覧", note: "土地をまとめて破壊・追放する、アンタップさせない、出るマナを変えるなどのカードです。" },
  extraTurns: { title: "追加ターンのカード一覧", note: "追加ターンに関わるカードです。相手が追加ターンを得るカードも含みます。" },
};
const sourceLink = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const BRACKET_OFFICIAL_LINK = sourceLink("https://magic.wizards.com/en/news/announcements/commander-brackets-beta-update-december-14-2026", "公式のブラケット基準（2026年12月14日・英語）");
const BRACKET_WALKER_NOTE = "<span>このアプリ独自の扱い：プレインズウォーカーは使い方しだいのため、目安の数字は上げずに「要確認」としています。</span>";
Object.assign(BRACKET_LISTS.combos, { example: "例：タッサの神託者 / Twinflame", source: `<span>コンボのデータ：${sourceLink("https://commanderspellbook.com/", "Commander Spellbook")}（有志が運営するコンボ集）</span><span>「2枚だけで成立」と「条件付き」の区別は、Commander Spellbookのデータをもとに、このアプリで分けています。</span>` });
Object.assign(BRACKET_LISTS.landDenial, { example: "例：ハルマゲドン / Blood Moon", source: `<span>カードの分類：${sourceLink("https://scryfall.com/search?q=otag%3Amass-land-denial+legal%3Acommander", "Scryfallのタグ「mass-land-denial」")}（有志による分類）</span><span>考え方：${sourceLink("https://magic.wizards.com/en/news/announcements/introducing-commander-brackets-beta", "公式の説明（英語）")}。プレイヤー1人につき4つ以上の土地を破壊・追放・手札に戻す、タップしたままにする、出るマナを変えるなどのカード</span><span>公式は例を挙げているだけで、全カードの一覧は公開していません。</span>${BRACKET_WALKER_NOTE}` });
Object.assign(BRACKET_LISTS.extraTurns, { example: "例：時間のねじれ / Nexus of Fate", source: `<span>カードの分類：${sourceLink("https://scryfall.com/search?q=otag%3Aextra-turn+legal%3Acommander", "Scryfallのタグ「extra-turn」")}（有志による分類）</span><span>条件：${BRACKET_OFFICIAL_LINK}。1枚だけなら問題なく、2枚以上は4以上と判定しています。</span>${BRACKET_WALKER_NOTE}` });
const BRACKET_COMBO_PAGE = 60;
const bracketListView = { kind: "combos", names: null, shown: {}, deckCombos: new Set() };
function bracketComboNames() {
  return bracketListView.names ||= BRACKET_DATA.cards.map(([oracleId, name]) => preferredIndexedJapaneseName({ oracle_id: oracleId, name }) || name);
}
function renderBracketList() {
  const { kind, shown } = bracketListView, query = normalizeCardName($("#bracketListQuery").value || "");
  const hit = names => !query || names.some(name => normalizeCardName(name).includes(query));
  let total = 0, count = 0, html = "";
  if (kind === "combos") {
    const names = bracketComboNames(), found = BRACKET_DATA.combos.filter(([a, b]) => hit([names[a], names[b], BRACKET_DATA.cards[a][1], BRACKET_DATA.cards[b][1]]));
    total = BRACKET_DATA.combos.length; count = found.length;
    const comboRow = ([a, b, , effects, id], note = "") => `<a href="https://commanderspellbook.com/combo/${encodeURIComponent(id)}/" target="_blank" rel="noopener noreferrer"><span>${esc(names[a])} ＋ ${esc(names[b])}</span><small>${esc(bracketEffectText(effects))}${note}</small></a>`;
    // The combos the open deck has: closed at first, and kept as it was while searching.
    const used = found.filter(row => bracketListView.deckCombos.has(row[4])), usedOpen = $("#bracketListGroups [data-bracket-group=used]")?.open;
    const usedGroup = used.length ? `<details class="reserved-list-set bracket-used" data-bracket-group="used"${usedOpen ? " open" : ""}><summary><span>採用されている2枚コンボ</span><small>${used.length}組</small></summary><div class="bracket-combos">${used.map(row => comboRow(row, row[2] ? "" : "（条件付き）")).join("")}</div></details>` : "";
    html = usedGroup + [["sure", "2枚だけで成立", found.filter(row => row[2])], ["conditional", "条件付き（別のきっかけなどが必要）", found.filter(row => !row[2])]].filter(([, , rows]) => rows.length).map(([key, label, rows]) => {
      const limit = shown[key] || BRACKET_COMBO_PAGE;
      return `<details class="reserved-list-set" data-bracket-group="${key}" ${key === "sure" || query || shown[key] ? "open" : ""}><summary><span>${label}</span><small>${rows.length}組</small></summary><div class="bracket-combos">${rows.slice(0, limit).map(row => comboRow(row)).join("")}${rows.length > limit ? `<button type="button" class="ghost" data-bracket-more="${key}">さらに表示（残り ${rows.length - limit}組）</button>` : ""}</div></details>`;
    }).join("");
  } else {
    const rows = BRACKET_DATA[kind], found = rows.filter(row => hit([row.name, banListName(row)]));
    total = rows.length; count = found.length;
    html = found.length ? cardListTiles(found) : "";
  }
  const unit = kind === "combos" ? "組" : "種";
  $("#bracketListStatus").textContent = total ? `全${total}${unit}${query ? `・該当 ${count}${unit}` : ""}` : "一覧を読み込めませんでした。通信できる場所でアプリを開き直してください。";
  $("#bracketListGroups").innerHTML = html || (total ? '<p class="muted">該当するカードはありません。</p>' : "");
}
async function openBracketList(kind) {
  bracketListView.kind = kind;
  bracketListView.shown = {};
  $("#bracketListQuery").value = "";
  $("#bracketListTitle").textContent = BRACKET_LISTS[kind].title;
  $("#bracketListDialog").setAttribute("aria-label", BRACKET_LISTS[kind].title);
  $("#bracketListNote").textContent = BRACKET_LISTS[kind].note;
  $("#bracketListView").hidden = kind === "combos";
  $("#bracketListQuery").placeholder = BRACKET_LISTS[kind].example;
  $("#bracketListSource").innerHTML = `<b>出典</b>${BRACKET_LISTS[kind].source}<span>データは${BRACKET_DATA.checkedAt}時点のものです。</span>`;
  $("#bracketListGroups").innerHTML = "";
  $("#bracketListStatus").textContent = "読み込み中…";
  $("#bracketListDialog").showModal();
  $("#bracketListDialog .dialog-card").scrollTop = 0;
  $("#bracketListTop").hidden = true;
  // The Japanese names come from the search index, which is ready a moment after the start.
  await jpIndexReady;
  if (bracketListView.kind === kind) renderBracketList();
}

// Legalities for the cards in decks: card key -> { name, legalities, at }. Kept apart from the decks (and out of
// backups), because what is legal changes with every rotation and announcement.
const DECK_LEGALITY_CACHE_KEY = "mtg-pocket.deckLegalityCache.v1";
const DECK_LEGALITY_CACHE_MS = 24 * 60 * 60 * 1000;
const DECK_LEGALITY_RETRY_MS = 60 * 1000;
let deckLegalityCache = null, deckLegalityTimer = null;
const deckLegalityAsked = new Map();
function deckLegalities() {
  if (!deckLegalityCache) {
    let saved = null;
    try { saved = JSON.parse(appStorage.getItem(DECK_LEGALITY_CACHE_KEY) || "null"); } catch {}
    deckLegalityCache = new Map(Array.isArray(saved) ? saved : []);
  }
  return deckLegalityCache;
}
// The looked-up legality first. Until then the one stored on the card, unless every format says not_legal: that is
// how gold-bordered and other memorabilia printings of playable cards are stored.
function deckCardStatus(card, format) {
  const key = deckTokenLookup(card)?.key, known = key && deckLegalities().get(key);
  const stored = card?.legalities && Object.values(card.legalities).some(value => value !== "not_legal") ? card.legalities : null;
  return cardFormatStatus(known?.name || card?.name || "", known?.legalities || stored, FORMAT_LEGALITY_KEYS[format]);
}
function deckLegalityName(card) {
  return deckLegalities().get(deckTokenLookup(card)?.key)?.name || card?.name || "";
}
// Marks the tiles in place, so a lookup that ends while cards are being moved never redraws the deck.
function paintDeckLegality() {
  const deck = state.editingDeck, panel = $("#deckLegality");
  if (!deck) return;
  const found = new Map(), changers = new Map(), commander = isCommanderDeck(deck), changerRows = commander ? savedGameChangers()?.rows || null : null;
  els.deckCards.querySelectorAll(".deck-content-card").forEach(tile => {
    const entry = deck.entries.find(item => item.cardId === tile.dataset.cardId && item.section === tile.dataset.section);
    const card = entry && cardForDeckEntry(entry), status = card ? deckCardStatus(card, deck.format) : "";
    const banned = status === "banned", off = banned || status === "not_legal";
    tile.classList.toggle("deck-banned-card", banned);
    tile.classList.toggle("deck-unusable-card", off && !banned);
    tile.querySelector(".deck-legality-badge")?.remove();
    tile.dataset.label ||= tile.getAttribute("aria-label") || "";
    const category = commander && card && !off ? gameChangerCategory({ ...card, name: deckLegalityName(card) }, changerRows) : "", fastMana = category === GAME_CHANGER_FAST_MANA;
    tile.querySelector(".deck-changer-badge")?.remove();
    tile.setAttribute("aria-label", `${tile.dataset.label}${off ? `、${deck.format}で${banned ? "禁止" : "使用不可"}` : ""}${category ? `、ゲームチェンジャー（${category}）` : ""}`);
    if (category) {
      tile.insertAdjacentHTML("beforeend", `<span class="deck-changer-badge" aria-hidden="true"><b>ゲーム<wbr>チェンジャー</b>${fastMana ? "<i>ファストマナ</i>" : ""}</span>`);
      if (isDeckBuildSection(entry.section)) changers.set(card.oracleId || card.name || entry.cardId, { label: nameOf(card), category, fastMana });
    }
    if (!off) return;
    tile.insertAdjacentHTML("beforeend", `<span class="deck-legality-badge" aria-hidden="true">${banned ? "禁止" : "使用不可"}</span>`);
    const name = deckLegalityName(card) || entry.cardId;
    if (!found.has(name)) found.set(name, { label: nameOf(card), banned, since: banned ? banSinceText(FORMAT_LEGALITY_KEYS[deck.format], name) : "" });
  });
  paintDeckBracket(deck, changerRows);
  const changerList = [...changers.values()], fastCount = changerList.filter(row => row.fastMana).length;
  $("#deckGameChangers").hidden = !changerList.length;
  $("#deckGameChangerCount").textContent = `${changerList.length}種${fastCount ? `（うちファストマナ ${fastCount}種）` : ""}`;
  $("#deckGameChangerList").innerHTML = GAME_CHANGER_CATEGORIES.map(([label]) => label).concat("カテゴリー未登録").map(label => [label, changerList.filter(row => row.category === label)]).filter(([, list]) => list.length)
    .map(([label, list]) => `<li class="${label === GAME_CHANGER_FAST_MANA ? "fast-mana" : ""}"><b>${esc(label)}</b><span>${list.map(row => esc(row.label)).join("<br>")}</span></li>`).join("");
  const rows = [...found.values()].sort((a, b) => b.banned - a.banned), bannedCount = rows.filter(row => row.banned).length;
  panel.hidden = !rows.length;
  $("#deckLegalityTitle").textContent = `${deck.format}で使えないカード`;
  $("#deckLegalityCount").textContent = [bannedCount && `禁止 ${bannedCount}種`, rows.length - bannedCount && `使用不可 ${rows.length - bannedCount}種`].filter(Boolean).join("・");
  $("#deckLegalityList").innerHTML = rows.map(row => `<li><b class="${row.banned ? "banned" : ""}">${row.banned ? "禁止" : "使用不可"}</b><span>${esc(row.label)}${row.since ? `<small>${esc(row.since)}から禁止</small>` : ""}</span></li>`).join("");
}
function refreshDeckLegality() {
  paintDeckLegality();
  if (isCommanderDeck()) refreshDeckGameChangers();
  clearTimeout(deckLegalityTimer);
  if (!FORMAT_LEGALITY_KEYS[state.editingDeck?.format]) return;
  deckLegalityTimer = setTimeout(loadDeckLegality, 300);
}
async function loadDeckLegality() {
  const deck = state.editingDeck, known = deckLegalities(), now = Date.now(), wanted = new Map();
  for (const entry of deck?.entries || []) {
    const lookup = deckTokenLookup(cardForDeckEntry(entry));
    if (!lookup || now - (known.get(lookup.key)?.at || 0) < DECK_LEGALITY_CACHE_MS || now - (deckLegalityAsked.get(lookup.key) || 0) < DECK_LEGALITY_RETRY_MS) continue;
    wanted.set(lookup.key, lookup.identifier);
  }
  if (!wanted.size) return;
  wanted.forEach((identifier, key) => deckLegalityAsked.set(key, now));
  try {
    await fetchDeckTokenChunks([...wanted.values()], card => {
      const legalities = Object.fromEntries(Object.values(FORMAT_LEGALITY_KEYS).filter(key => card.legalities?.[key]).map(key => [key, card.legalities[key]]));
      [`oracle:${card.oracle_id}`, `id:${card.id}`, `name:${card.name}`].forEach(key => { if (wanted.has(key)) known.set(key, { name: card.name, legalities, at: now }); });
    });
    appStorage.setItem(DECK_LEGALITY_CACHE_KEY, JSON.stringify([...known]));
  } catch { /* offline or Scryfall down: the marks stay as they are, and the next redraw a minute later asks again */ }
  if (state.editingDeck) paintDeckLegality();
}

function scheduleDeckTokenRefresh() {
  clearTimeout(deckTokenTimer);
  if (els.deckTokenPanel.open) deckTokenTimer = setTimeout(refreshDeckTokens, 300);
}

function renderDeckStats() {
  const deck = state.editingDeck;
  if (!deck?.entries?.length) {
    els.deckStats.hidden = true;
    els.deckStats.innerHTML = "";
    return;
  }
  const stats = deckStatsForEntries(deck.entries.filter(entry => isDeckBuildSection(entry.section)));
  const maxColor = Math.max(1, ...stats.colors.values());
  const maxMana = Math.max(1, ...stats.mana.values());
  const maxType = Math.max(1, ...stats.types.values());
  const statsOpen = state.deckStatsOpen === true;
  const price = deckReferencePrice(deck.entries);
  // Each part stays on one line, so a narrow screen never splits "参考価格 約" from its amount.
  const priceParts = [["commander", "統率者"], ["main", "メイン"], ["side", "サイド"]]
    .filter(([section]) => price.bySection[section] > 0).map(([section, label]) => `<span class="nowrap">${label} ${formatYen(price.bySection[section])}</span>`);
  if (price.unpriced) priceParts.push(`<span class="nowrap">価格未取得 ${price.unpriced}枚</span>`);
  const unownedCount = price.unpricedCards.filter(item => !item.owned && item.card?.scryfallId).length;
  const unpricedList = price.unpricedCards.length ? `<details class="deck-unpriced" ${state.deckUnpricedOpen ? "open" : ""}><summary>（確認用）価格未取得のカード ${price.unpriced}枚</summary><p>価格は所持カードについて自動で取得します。未所持のカードは、下のボタンで必要なときに取得できます（Wisdom Guild、1枚ずつのため少し時間がかかります）。</p>${unownedCount ? `<p class="deck-unpriced-actions"><button type="button" class="ghost deck-unpriced-fetch">未所持カード${unownedCount}種類の価格を取得</button><span class="deck-unpriced-status" role="status"></span></p>` : ""}<ul>${price.unpricedCards
    .map(({ card, quantity, section, owned }) => `<li>${esc(card ? nameOf(card) : "削除済みカード")}${owned ? "" : "（未所持）"} <small>${esc(sectionLabel(section))} ${quantity}枚${card?.set ? ` ・ ${esc(String(card.set).toUpperCase())} #${esc(card.collectorNumber || "")}` : ""}</small></li>`).join("")}</ul></details>` : "";
  els.deckStats.hidden = false;
  els.deckStats.innerHTML = `<button type="button" class="deck-stats-title" aria-expanded="${statsOpen}">
      <span><b>デッキ統計</b><small>土地 ${stats.lands}枚 / 非土地 ${stats.nonlands}枚</small>${price.total > 0 ? `<small class="nowrap">参考価格 約${formatYen(price.total)}</small>` : ""}</span>
      <em>${statsOpen ? "▲" : "▼"}</em>
    </button>
    <div class="deck-stats-body" ${statsOpen ? "" : "hidden"}>
      <div class="deck-stat-summary">
        <span><b>${stats.total}</b>総枚数</span>
        <span><b>${stats.lands}</b>土地</span>
        <span><b>${stats.nonlands}</b>非土地</span>
      </div>
      <p class="deck-price"><b class="nowrap">参考価格 ${price.total > 0 ? `約${formatYen(price.total)}` : "なし"}</b><small>${priceParts.join(" ・ ") || "価格を取得したカードがありません"}。保存済みの価格から計算しています。</small></p>
      ${unpricedList}
      <div class="deck-stat-grid">
        <section><h4>色分布</h4>${renderStatBars(stats.colors, maxColor, "color")}</section>
        <section><h4>マナカーブ</h4>${renderStatBars(stats.mana, maxMana, "mana")}</section>
        <section><h4>タイプ内訳</h4>${renderStatBars(stats.types, maxType, "type")}</section>
      </div>
    </div>`;
  els.deckStats.querySelector(".deck-stats-title")?.addEventListener("click", () => {
    state.deckStatsOpen = !statsOpen;
    renderDeckStats();
  });
  els.deckStats.querySelector(".deck-unpriced")?.addEventListener("toggle", event => { state.deckUnpricedOpen = event.currentTarget.open; });
  els.deckStats.querySelector(".deck-unpriced-fetch")?.addEventListener("click", event => fetchUnownedDeckPrices(event.currentTarget, price.unpricedCards));
}

// B-5: prices for cards the deck uses but the collection does not have are fetched only on request.
async function fetchUnownedDeckPrices(button, unpricedCards) {
  const status = button.parentElement.querySelector(".deck-unpriced-status");
  if (!navigator.onLine) { status.textContent = "オフラインのため取得できません"; return; }
  const cards = [...new Map(unpricedCards.filter(item => !item.owned && item.card?.scryfallId).map(item => [priceCacheKeyForCard(item.card, "wisdom-guild"), item.card])).values()];
  button.disabled = true;
  await hydrateWisdomGuildPrices({ force: true, quiet: true, cards, mode: "デッキの未所持カード", onProgress: stats => { status.textContent = `取得中 ${stats.done}/${stats.candidates}`; } });
  renderDeckStats();
  const after = deckReferencePrice(state.editingDeck?.entries || []);
  const left = after.unpricedCards.filter(item => !item.owned).length;
  showToast(left ? `未所持カードの価格を取得しました。${left}種類はWisdom Guildに出品がないか、取得できませんでした。` : "未所持カードの価格を取得しました");
}

function groupedOwnedDeckCards(query) {
  const groups = new Map();
  const color = els.deckOwnedColor.value;
  const mana = els.deckOwnedMana.value;
  const type = els.deckOwnedType.value;
  const favoriteGroupId = els.deckOwnedFavoriteGroup?.value || "";
  state.collection.filter(card => {
    const textMatch = collectionCardMatchesText(card, query);
    const identity = card.colorIdentity || card.colors || [];
    const colorMatch = !color || (color === "C" ? identity.length === 0 : color === "M" ? identity.length > 1 : identity.includes(color));
    const manaValue = Number(card.manaValue || 0);
    const manaMatch = !mana || (mana === "7+" ? manaValue >= 7 : manaValue === Number(mana));
    const typeMatch = !type || String(card.typeLine || "").toLowerCase().includes(type.toLowerCase());
    const favoriteMatch = favoriteGroupMatch(card, favoriteGroupId);
    return textMatch && colorMatch && manaMatch && typeMatch && favoriteMatch;
  }).forEach(card => {
    const key = card.scryfallId || `${card.name}:${card.image}`;
    if (!groups.has(key)) groups.set(key, { card, quantity: 0 });
    groups.get(key).quantity += Number(card.quantity || 0);
  });
  return [...groups.values()];
}

function deckImageButton(card, metadata, attributes, action = "デッキに追加") {
  return `<button type="button" class="deck-card-choice" ${attributes} aria-label="${esc(nameOf(card))}の${action}"><img ${localizedImageAttrs(card)} src="${esc(imageOf(card))}" alt="" loading="lazy"><span><b>${esc(nameOf(card))}</b>${esc(metadata)}</span></button>`;
}

function deckCountsForCard(card) {
  const counts = { commander: 0, main: 0, side: 0, maybe: 0 };
  state.editingDeck.entries.forEach(entry => {
    if (deckEntryMatchesCard(entry, card) && counts[entry.section] != null) counts[entry.section] += Number(entry.quantity || 0);
  });
  return counts;
}

function updateDeckOwnedFilterSummary() {
  const chips = [];
  const colorText = els.deckOwnedColor.selectedOptions[0]?.textContent || "";
  const manaText = els.deckOwnedMana.selectedOptions[0]?.textContent || "";
  const typeText = els.deckOwnedType.selectedOptions[0]?.textContent || "";
  const favoriteGroupText = selectedOptionText(els.deckOwnedFavoriteGroup);
  if (els.deckOwnedColor.value) chips.push(`色:${colorText}`);
  if (els.deckOwnedMana.value) chips.push(`マナ:${manaText}`);
  if (els.deckOwnedType.value) chips.push(`タイプ:${typeText}`);
  if (favoriteGroupText) chips.push(`お気に入り:${favoriteGroupText}`);
  els.deckOwnedFilterSummary.textContent = chips.length ? `詳細条件：${chips.join("・")}` : "詳細条件：指定なし";
}

function deckCountBadgesForCard(card) {
  const counts = deckCountsForCard(card);
  const sections = deckDisplaySections();
  const badges = sections.filter(section => counts[section] > 0).map(section => `<span>${sectionLabel(section)} ${counts[section]}</span>`);
  return badges.length ? badges.join("") : "<span>未追加</span>";
}

function deckOwnedChoiceButton(card) {
  // Lots of one print differ only by finish here, so Foil / Etched is spelled out.
  const meta = `${esc(card.set || "")} #${esc(card.collectorNumber || "")}${cardFinishKind(card) ? ` · ${cardFinishText(card)}` : ""}${card.typeLine ? ` · ${esc(card.typeLine)}` : ""}`;
  const sections = deckDisplaySections();
  const buttons = sections.map(section => `<button type="button" data-owned-add-section="${section}" data-id="${esc(card.id)}">${sectionLabel(section)}＋</button>`).join("");
  return `<div class="deck-owned-choice" data-id="${esc(card.id)}">
    <img ${localizedImageAttrs(card)} src="${esc(imageOf(card))}" alt="" loading="lazy">
    <span class="deck-owned-main"><strong>${esc(nameOf(card))}</strong><small>${meta}</small></span>
    <span class="deck-added-counts">${deckCountBadgesForCard(card)}</span>
    <span class="deck-owned-add-buttons">${buttons}</span>
  </div>`;
}

function isCommanderDeck(deck = state.editingDeck) {
  return deck?.format === "統率者戦";
}

function sectionLabel(section) {
  return { main: "メイン", side: "サイド", commander: "統率者" }[section] || "メイン";
}

function isDeckBuildSection(section) {
  return section === "main" || section === "side" || section === "commander";
}

function deckDisplaySections() {
  return isCommanderDeck() ? ["commander", "main", "side", "maybe"] : ["main", "side", "maybe"];
}

function sectionLabel(section) {
  return { main: "メイン", side: "サイド", commander: "統率者", maybe: "候補" }[section] || "メイン";
}

function mergeDeckEntryInto(cardId, card, section, quantity) {
  const entry = state.editingDeck.entries.find(item => item.cardId === cardId && item.section === section);
  if (entry) entry.quantity += quantity; else state.editingDeck.entries.push({ cardId, card, section, quantity });
}

function normalizeDeckSectionsForFormat() {
  if (isCommanderDeck()) return;
  const commanderEntries = state.editingDeck.entries.filter(entry => entry.section === "commander");
  if (!commanderEntries.length) return;
  state.editingDeck.entries = state.editingDeck.entries.filter(entry => entry.section !== "commander");
  commanderEntries.forEach(entry => mergeDeckEntryInto(entry.cardId, entry.card, "main", entry.quantity));
  if (state.editingDeckEntry?.section === "commander") state.editingDeckEntry.section = "main";
}

function applyDeckFormFields() {
  if (!state.editingDeck) return;
  state.editingDeck.name = els.deckName.value.trim() || "名称未設定のデッキ";
  state.editingDeck.format = els.deckFormat.value;
  state.editingDeck.memo = els.deckMemo.value.trim();
  normalizeDeckSectionsForFormat();
  if (!state.editingDeck.createdAt) state.editingDeck.createdAt = Date.now();
  state.editingDeck.updatedAt = Date.now();
  if (els.deckDates) els.deckDates.textContent = `作成日 ${formatDeckDate(state.editingDeck.createdAt)}・更新日 ${formatDeckDate(state.editingDeck.updatedAt)}`;
}

let deckTextSaveTimer = null;
let pendingDeckTextId = null;
let deckTextComposing = false;
let deckTextListDirty = false;

function cancelDeckTextSave() {
  clearTimeout(deckTextSaveTimer);
  deckTextSaveTimer = null;
  pendingDeckTextId = null;
}

function flushDeckTextSave() {
  const id = pendingDeckTextId;
  cancelDeckTextSave();
  if (id && state.editingDeck?.id === id) autoSaveEditingDeck(false);
}

function scheduleDeckTextSave(event) {
  if (!state.editingDeck) return;
  pendingDeckTextId = state.editingDeck.id;
  clearTimeout(deckTextSaveTimer);
  if (deckTextComposing || event?.isComposing) return;
  deckTextSaveTimer = setTimeout(flushDeckTextSave, 400);
}

function autoSaveEditingDeck(refreshList = true) {
  cancelDeckTextSave();
  if (!state.editingDeck) return;
  applyDeckFormFields();
  const savedDeck = structuredClone(state.editingDeck);
  const index = state.decks.findIndex(item => item.id === savedDeck.id);
  if (index >= 0) state.decks[index] = savedDeck; else state.decks.unshift(savedDeck);
  const saving = persist(["decks"]);
  if (refreshList) { renderDecks(); deckTextListDirty = false; }
  else deckTextListDirty = true;
  return saving;
}

function syncCommanderOptions() {
  const allowCommander = isCommanderDeck();
  [els.deckSection, els.deckEntrySection].forEach(select => {
    const option = select.querySelector('option[value="commander"]');
    if (!option) return;
    option.hidden = !allowCommander;
    option.disabled = !allowCommander;
    if (!allowCommander && select.value === "commander") select.value = "main";
  });
  document.querySelectorAll("[data-deck-section-target]").forEach(button => {
    const disabled = button.dataset.deckSectionTarget === "commander" && !allowCommander;
    button.hidden = disabled;
    button.disabled = disabled;
    button.classList.toggle("active", button.dataset.deckSectionTarget === els.deckSection.value);
  });
}

// How each deck card is drawn. "split" deals the deck's copies out of the owned lots of that print, in deck order
// (commander, main, side), starting with the lot the deck card points to, then non-Foil, then the rest; lots that
// look the same (finish and language) share one tile, and copies nobody owns stay on the first tile as missing.
// So 4 copies with Foil 1 + normal 4 owned show as Foil 1 + normal 3. "merged" draws one tile per deck card, in the
// non-Foil look when a non-Foil copy is owned. Candidates (maybe) never take owned copies.
function deckEntryDisplayParts(entries, mode = state.deckDisplayMode) {
  const order = { commander: 0, main: 1, side: 2, maybe: 3 };
  const pools = new Map();
  const result = new Map();
  const sorted = [...entries].sort((a, b) => (order[a.section] ?? 1) - (order[b.section] ?? 1));
  const lotsOf = id => id ? state.collection.filter(item => item.scryfallId === id && Number(item.quantity || 0) > 0) : [];
  const poolOf = id => { if (!pools.has(id)) pools.set(id, new Map(lotsOf(id).map(lot => [lot.id, Number(lot.quantity || 0)]))); return pools.get(id); };
  // Copies with a chosen 仕様・状態 take the owned copies like them first, so the others do not use those up.
  const reserved = new Map();
  if (mode !== "merged") for (const entry of sorted) {
    const card = cardForDeckEntry(entry);
    if (!card?.look || entry.section === "maybe") continue;
    const pool = poolOf(card.scryfallId || "");
    let left = Number(entry.quantity || 0);
    const like = lotsOf(card.scryfallId).filter(lot => (cardFinishKind(lot) || "normal") === card.finish)
      .sort((a, b) => (normalizeCardCondition(b.condition) === card.condition) - (normalizeCardCondition(a.condition) === card.condition));
    for (const lot of like) { const take = Math.min(left, pool.get(lot.id)); pool.set(lot.id, pool.get(lot.id) - take); left -= take; }
    reserved.set(entry, Number(entry.quantity || 0) - left);
  }
  for (const entry of sorted) {
    const card = cardForDeckEntry(entry);
    const quantity = Number(entry.quantity || 0);
    const id = card?.scryfallId || "";
    const lots = lotsOf(id);
    const key = `${entry.section}\n${entry.cardId}`;
    if (!lots.length) { result.set(key, [{ card, quantity, missing: null }]); continue; }
    if (mode === "merged" || entry.section === "maybe") {
      const plain = lots.find(lot => !cardFinishKind(lot) && lot.language === card.language) || lots.find(lot => !cardFinishKind(lot));
      const look = mode === "merged" && !card.look && cardFinishKind(card) && plain ? plain : card;
      result.set(key, [{ card: look, quantity, missing: null }]);
      continue;
    }
    const pool = poolOf(id);
    const ordered = [...lots].sort((a, b) => (b.id === entry.cardId) - (a.id === entry.cardId) ||
      Boolean(cardFinishKind(a)) - Boolean(cardFinishKind(b)) || (b.language === card.language) - (a.language === card.language));
    const parts = [];
    let left = quantity - (reserved.get(entry) || 0);
    for (const lot of ordered) {
      const take = Math.min(left, pool.get(lot.id) || 0);
      if (!take) continue;
      pool.set(lot.id, pool.get(lot.id) - take);
      left -= take;
      if (card.look) continue;
      const look = `${cardFinishKind(lot)}|${lot.language || ""}`;
      const same = parts.find(part => part.look === look);
      if (same) same.quantity += take; else parts.push({ card: lot, look, quantity: take, missing: 0 });
    }
    if (card.look) parts.push({ card, quantity, missing: left });
    else if (left > 0) {
      if (parts.length) { parts[0].quantity += left; parts[0].missing = left; }
      else parts.push({ card, quantity: left, missing: left });
    }
    result.set(key, parts);
  }
  return result;
}

// The display parts of one entry, with its lent copies taken from the last parts first.
function deckSectionPartsWithLent(entry, displayParts) {
  const parts = (displayParts?.get(`${entry.section}\n${entry.cardId}`) || [{ card: cardForDeckEntry(entry), quantity: Number(entry.quantity || 0), missing: null }]).map(part => ({ ...part, lent: 0 }));
  let lent = deckLentQuantity(state.editingDeck, entry);
  for (let index = parts.length - 1; index >= 0 && lent > 0; index--) {
    const take = Math.min(lent, parts[index].quantity);
    parts[index].lent = take;
    lent -= take;
  }
  return parts;
}

// 「重ねる」 view: the other copies behind the front card, up to four cards in all. The number on the card is the count.
const DECK_STACK_MAX = 4;
function deckStackBacks(card, shown) {
  if (state.deckCardLayout !== "stack" || !card?.image) return "";
  const backs = Math.min(shown, DECK_STACK_MAX) - 1;
  return Array.from({ length: Math.max(0, backs) }, (_, index) => `<img class="deck-stack-back deck-stack-back-${backs - index}" ${localizedImageAttrs(card)} src="${esc(card.image)}" alt="" loading="lazy" draggable="false">`).join("");
}

function updateDeckLayoutSwitch() {
  document.querySelectorAll("[data-deck-layout]").forEach(button => {
    const active = button.dataset.deckLayout === state.deckCardLayout;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

async function setDeckCardLayout(value) {
  const previous = state.deckCardLayout;
  if (value === previous) return;
  state.deckCardLayout = ["stack", "list"].includes(value) ? value : "tile";
  updateDeckLayoutSwitch();
  if (state.editingDeck) renderDeckEditor();
  try {
    await appStorage.setItem(KEYS.deckCardLayout, state.deckCardLayout);
  } catch {
    showToast("表示は切り替えましたが、保存できませんでした");
  }
}

// 同名カードをまとめる (a setting): cards of one name in a section share one tile. The tile shows the entry marked
// `front` (else the first one); the mark sits on the entry, so it stays through art changes, versions and copies.
const deckOpenGroups = new Set();
function deckEntryGroupKey(entry) {
  const card = cardForDeckEntry(entry);
  return card?.oracleId || card?.oracle_id || normalizeCardName(card?.name || "") || entry.cardId;
}
// A section's entries as blocks in display order, the front one first. Ungrouped, every entry is its own block.
function deckSectionBlocks(section) {
  const entries = state.editingDeck.entries.filter(entry => entry.section === section);
  if (state.deckSameName !== "grouped") return entries.map(entry => [entry]);
  const groups = new Map();
  entries.forEach(entry => { const key = deckEntryGroupKey(entry); if (groups.has(key)) groups.get(key).push(entry); else groups.set(key, [entry]); });
  return [...groups.values()].map(list => { const front = list.find(entry => entry.front) || list[0]; return [front, ...list.filter(entry => entry !== front)]; });
}
function setDeckSectionOrder(section, ordered) {
  const next = [...ordered];
  state.editingDeck.entries = state.editingDeck.entries.map(entry => entry.section === section ? next.shift() : entry);
}
function setDeckGroupFront() {
  const entry = currentDeckEntry();
  const block = entry && deckSectionBlocks(entry.section).find(list => list.includes(entry));
  if (!block || block.length < 2) return;
  block.forEach(item => { delete item.front; });
  entry.front = true;
  autoSaveEditingDeck();
  renderDeckEditor(); renderDeckEntryEditor();
  showToast("まとめて表示するときの代表にしました");
}
function openDeckGroup(id) {
  deckOpenGroups.add(id);
  renderDeckEditor();
}
// One button closes every open group. Closing takes tiles away above the screen too, so the first card in view stays put.
function closeDeckGroups() {
  const scroller = els.deckDialog.querySelector(".deck-editor"), edge = scroller.getBoundingClientRect().top;
  const anchor = [...els.deckCards.querySelectorAll(".deck-content-card")].find(tile => tile.getBoundingClientRect().bottom > edge + 40);
  const top = anchor?.getBoundingClientRect().top;
  deckOpenGroups.clear();
  renderDeckEditor();
  const same = anchor && [...els.deckCards.querySelectorAll(".deck-content-card")].find(tile => anchor.dataset.openGroup ? tile.dataset.deckGroup === anchor.dataset.openGroup : tile.dataset.cardId === anchor.dataset.cardId && tile.dataset.section === anchor.dataset.section);
  if (same) scroller.scrollTop += same.getBoundingClientRect().top - top;
}
function updateDeckGroupsClose() {
  const count = new Set([...els.deckCards.querySelectorAll("[data-open-group]")].map(tile => tile.dataset.openGroup)).size;
  $("#closeDeckGroups").hidden = !count;
  $("#closeDeckGroups").textContent = count > 1 ? `開いたカードを閉じる（${count}組）` : "開いたカードを閉じる";
}

// Card types in the order the リスト view and the カードタイプ sort use. The front face decides, and any land is a land.
const DECK_TYPES = [["Creature", "クリーチャー"], ["Instant", "インスタント"], ["Sorcery", "ソーサリー"], ["Enchantment", "エンチャント"], ["Artifact", "アーティファクト"], ["Battle", "バトル"], ["Planeswalker", "プレインズウォーカー"], ["Land", "土地"]];
function deckTypeIndex(card) {
  const type = String(card?.typeLine || card?.type_line || "").split("//")[0];
  if (/\bLand\b/.test(type)) return DECK_TYPES.length - 1;
  const index = DECK_TYPES.findIndex(([name]) => type.includes(name));
  return index < 0 ? DECK_TYPES.length : index;
}
function deckBlockType(block) { return deckTypeIndex(cardForDeckEntry(block?.[0] || {})); }
// The block shown before or after this one: in the リスト view, the next one of the same card type.
function deckBlockNeighbor(blocks, index, direction) {
  const list = state.deckCardLayout === "list";
  for (let next = index + direction; index >= 0 && next >= 0 && next < blocks.length; next += direction) {
    if (!list || deckBlockType(blocks[next]) === deckBlockType(blocks[index])) return next;
  }
  return -1;
}
function deckListMana(card) {
  if (!card || deckTypeIndex(card) === DECK_TYPES.length - 1) return "";
  const colors = [..."WUBRG"].filter(color => (card.colorIdentity || card.color_identity || card.colors || []).includes(color));
  return `<span class="deck-list-mana" aria-hidden="true">${colors.map(color => `<i class="deck-list-color-${color}"></i>`).join("")}<b>${Number(card.manaValue ?? card.cmc ?? 0)}</b></span>`;
}

// `group`: { id, count, open }. A closed group's part holds the totals of its cards.
function deckContentTile(entry, part, section, group = null) {
  const label = sectionLabel(section), card = part.card, closed = group && !group.open;
  const missing = section === "maybe" ? 0 : part.missing ?? deckEntryShortage(entry);
  const dragging = deckDragState?.dragging && deckDragState.cardId === entry.cardId && deckDragState.section === entry.section;
  const selected = deckReorderSelection?.cardId === entry.cardId && deckReorderSelection?.section === entry.section;
  const shown = part.quantity - part.lent;
  const list = state.deckCardLayout === "list";
  const classes = ["deck-content-card", list ? "deck-list-row" : "", cardFinishClass(card), missing ? "missing-card" : "", part.lent ? "deck-lent-card" : "", part.lent && !shown ? "deck-lent-all" : "", dragging ? "deck-dragging-card" : "", deckReorderMode ? "deck-reorder-mode-card" : "", selected ? "deck-reorder-selected" : "", group?.open ? "deck-group-member" : ""].filter(Boolean).join(" ");
  const cardName = card ? nameOf(card) : "削除済みカード";
  const button = `<button type="button" class="${classes}" draggable="false" data-card-id="${esc(entry.cardId)}" data-section="${esc(entry.section)}"${closed ? ` data-deck-group="${esc(group.id)}" aria-expanded="false"` : group ? ` data-open-group="${esc(group.id)}"` : ""} aria-label="${esc(`${cardName}${!closed && cardFinishKind(card) ? `（${cardFinishKind(card) === "foil" ? "Foil" : "Etched"}）` : ""}${!closed && card?.look ? ` 状態${card.condition}` : ""} ${label} ${part.quantity}枚${closed ? `、${group.count}種類をまとめて表示中。タップで広げる` : "を編集"}${part.lent ? `、${part.lent}枚を一時的に抜いている` : ""}${missing ? `、${missing}枚不足` : ""}`)}">`;
  const badges = `${closed ? `<span class="deck-group-badge" aria-hidden="true">${group.count}種</span>` : cardFinishBadge(card)}${!closed && card?.look && card.condition !== "NM" ? `<span class="deck-condition-badge" aria-hidden="true">${esc(card.condition)}</span>` : ""}${closed ? "" : stampBadge(card)}${part.lent ? `<span class="deck-lent-badge" aria-hidden="true">抜き ${part.lent}</span>` : ""}${missing ? `<span class="deck-missing-badge">不足 ${missing}</span>` : ""}`;
  if (list) return `${button}<span class="deck-card-quantity" aria-hidden="true">${shown}</span><span class="deck-list-name"><strong>${esc(cardName)}</strong>${closed ? "" : `<small>${esc(card?.set || "")} #${esc(card?.collectorNumber || "")}</small>`}</span>${deckListMana(card)}${badges}</button>`;
  return `${button}${deckStackBacks(card, shown)}<img ${card ? localizedImageAttrs(card) : ""} src="${esc(card?.image || "")}" alt="" loading="lazy" draggable="false"><span class="deck-card-quantity" aria-hidden="true">${shown}</span>${badges}</button>`;
}
function deckBlockTiles(block, section, displayParts) {
  const tiles = block.flatMap(entry => deckSectionPartsWithLent(entry, displayParts).map(part => ({ entry, part })));
  if (state.deckSameName !== "grouped" || tiles.length < 2) return tiles.map(({ entry, part }) => deckContentTile(entry, part, section)).join("");
  const id = `${section}|${deckEntryGroupKey(block[0])}`, open = deckOpenGroups.has(id), group = { id, count: tiles.length, open };
  if (open) return tiles.map(({ entry, part }) => deckContentTile(entry, part, section, group)).join("");
  const sum = value => tiles.reduce((total, tile) => total + Number(value(tile) || 0), 0);
  return deckContentTile(block[0], { ...tiles[0].part, quantity: sum(tile => tile.part.quantity), lent: sum(tile => tile.part.lent), missing: sum(tile => tile.part.missing ?? deckEntryShortage(tile.entry)) }, section, group);
}

// リスト view: a section's cards under their card types; types without cards are left out.
function deckTypeLists(section, displayParts) {
  const blocks = deckSectionBlocks(section);
  return [...DECK_TYPES, ["", "その他"]].map(([, label], type) => {
    const own = blocks.filter(block => deckBlockType(block) === type);
    if (!own.length) return "";
    const count = own.flat().reduce((sum, entry) => sum + Number(entry.quantity || 0), 0);
    return `<div class="deck-type-group"><h4 class="deck-type-title"><span>${label}</span><b>${count}枚</b></h4>${own.map(block => deckBlockTiles(block, section, displayParts)).join("")}</div>`;
  }).join("");
}

function renderDeckSection(section, entries, emptyText = "", displayParts = null) {
  const label = sectionLabel(section);
  const count = entries.reduce((sum, entry) => sum + Number(entry.quantity || 0), 0);
  const content = entries.length ? `
    ${state.deckCardLayout === "list" ? deckTypeLists(section, displayParts) : `<div class="deck-content-grid${state.deckCardLayout === "stack" ? " deck-stack-grid" : ""}">
      ${deckSectionBlocks(section).map(block => deckBlockTiles(block, section, displayParts)).join("")}
    </div>`}` : `<div class="deck-section-empty">${esc(emptyText || `${label}にカードがありません`)}</div>`;
  const lent = deckLentTotal(state.editingDeck, entries);
  return `<section class="deck-section deck-section-${esc(section)}"><div class="deck-section-title"><span>${esc(label)}</span><b>${count}枚${lent ? `（抜き ${lent}枚）` : ""}</b></div>${content}</section>`;
}

// Cards shown as one tile move together.
function reorderDeckEntryWithinSection(section, cardId, targetCardId) {
  if (!state.editingDeck || cardId === targetCardId) return false;
  const blocks = deckSectionBlocks(section);
  const fromIndex = blocks.findIndex(block => block.some(entry => entry.cardId === cardId));
  const targetIndex = blocks.findIndex(block => block.some(entry => entry.cardId === targetCardId));
  if (fromIndex < 0 || targetIndex < 0 || fromIndex === targetIndex) return false;
  const [moved] = blocks.splice(fromIndex, 1);
  blocks.splice(targetIndex, 0, moved);
  setDeckSectionOrder(section, blocks.flat());
  return true;
}

function endDeckDrag() {
  if (deckDragState?.timer) clearTimeout(deckDragState.timer);
  if (deckDragState?.dragging) {
    suppressNextDeckCardClick = true;
    window.setTimeout(() => { suppressNextDeckCardClick = false; }, 350);
  }
  deckDragState = null;
  document.body.classList.remove("deck-dragging");
  document.removeEventListener("pointermove", handleDeckDragMove);
  document.removeEventListener("pointerup", endDeckDrag);
  document.removeEventListener("pointercancel", endDeckDrag);
}

function handleDeckDragMove(event) {
  if (!deckDragState) return;
  const dx = event.clientX - deckDragState.startX;
  const dy = event.clientY - deckDragState.startY;
  if (!deckDragState.dragging) {
    if (Math.hypot(dx, dy) > 18) endDeckDrag();
    return;
  }
  event.preventDefault();
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".deck-content-card");
  if (!target || !els.deckCards.contains(target)) return;
  if (target.dataset.section !== deckDragState.section || target.dataset.cardId === deckDragState.cardId) return;
  if (!reorderDeckEntryWithinSection(deckDragState.section, deckDragState.cardId, target.dataset.cardId)) return;
  autoSaveEditingDeck();
  renderDeckEditor();
}

function startDeckDrag(button, event) {
  if (!deckDragState || deckDragState.button !== button) return;
  deckDragState.dragging = true;
  document.body.classList.add("deck-dragging");
  button.classList.add("deck-dragging-card");
  button.setPointerCapture?.(event.pointerId);
  showToast("カードを動かして並び替え");
  document.addEventListener("pointermove", handleDeckDragMove, { passive: false });
  document.addEventListener("pointerup", endDeckDrag, { once: true });
  document.addEventListener("pointercancel", endDeckDrag, { once: true });
}

function attachDeckContentCardHandlers(button) {
  button.addEventListener("click", () => {
    if (suppressNextDeckCardClick) {
      suppressNextDeckCardClick = false;
      return;
    }
    openDeckEntryEditor(button.dataset.cardId, button.dataset.section);
  });
  button.addEventListener("pointerdown", event => {
    if (event.button && event.button !== 0) return;
    endDeckDrag();
    button.setPointerCapture?.(event.pointerId);
    deckDragState = {
      button,
      cardId: button.dataset.cardId,
      section: button.dataset.section,
      startX: event.clientX,
      startY: event.clientY,
      pointerId: event.pointerId,
      dragging: false,
      timer: window.setTimeout(() => startDeckDrag(button, event), 300),
    };
  });
  button.addEventListener("pointermove", event => {
    if (deckDragState && !deckDragState.dragging) handleDeckDragMove(event);
  });
  button.addEventListener("pointerup", endDeckDrag);
  button.addEventListener("pointercancel", endDeckDrag);
  button.addEventListener("lostpointercapture", () => {
    if (!deckDragState?.dragging) endDeckDrag();
  });
  button.addEventListener("contextmenu", event => {
    if (!deckDragState?.dragging) return;
    event.preventDefault();
  });
  button.addEventListener("dragstart", event => {
    deckDragState = {
      button,
      cardId: button.dataset.cardId,
      section: button.dataset.section,
      startX: event.clientX,
      startY: event.clientY,
      pointerId: null,
      dragging: true,
      timer: null,
    };
    suppressNextDeckCardClick = true;
    document.body.classList.add("deck-dragging");
    button.classList.add("deck-dragging-card");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", `${button.dataset.section}:${button.dataset.cardId}`);
  });
  button.addEventListener("dragover", event => {
    if (!deckDragState?.dragging) return;
    if (button.dataset.section !== deckDragState.section || button.dataset.cardId === deckDragState.cardId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  });
  button.addEventListener("drop", event => {
    if (!deckDragState?.dragging) return;
    event.preventDefault();
    if (button.dataset.section !== deckDragState.section || button.dataset.cardId === deckDragState.cardId) return;
    if (reorderDeckEntryWithinSection(deckDragState.section, deckDragState.cardId, button.dataset.cardId)) {
      autoSaveEditingDeck();
      renderDeckEditor();
    }
    endDeckDrag();
  });
  button.addEventListener("dragend", endDeckDrag);
}

function updateDeckReorderButton() {
  if (!els.reorderDeckCards) return;
  els.reorderDeckCards.hidden = !deckReorderMode;
  $("#openDeckSort").hidden = $("#startDeckReorder").hidden = deckReorderMode;
}

function endDeckDrag() {
  if (deckDragState?.timer) clearTimeout(deckDragState.timer);
  deckDragState = null;
  document.body.classList.remove("deck-dragging");
}

function clearDeckReorderSelection() {
  deckReorderSelection = null;
  document.activeElement?.blur?.();
}

function finishDeckReorderMode() {
  deckReorderMode = false;
  clearDeckReorderSelection();
  updateDeckReorderButton();
}

function setDeckReorderMode(enabled, selection = null) {
  endDeckDrag();
  deckReorderMode = enabled;
  if (enabled) deckOpenGroups.clear();
  deckReorderSelection = selection;
  updateDeckReorderButton();
  renderDeckEditor();
  showToast(enabled ? (selection ? "移動先のカードを選んでください" : "動かすカード、移動先のカードの順にタップしてください") : "入れ替えを終了しました");
}

function handleDeckReorderClick(button) {
  const cardId = button.dataset.cardId;
  const section = button.dataset.section;
  if (!deckReorderSelection) {
    deckReorderSelection = { cardId, section };
    showToast("移動先のカードを選んでください");
    renderDeckEditor();
    return;
  }
  if (deckReorderSelection.cardId === cardId && deckReorderSelection.section === section) {
    finishDeckReorderMode();
    showToast("選択を解除しました");
    renderDeckEditor();
    return;
  }
  if (deckReorderSelection.section !== section) {
    deckReorderSelection = { cardId, section };
    showToast("同じ区分内で移動先を選んでください");
    renderDeckEditor();
    return;
  }
  if (state.deckCardLayout === "list") {
    const blocks = deckSectionBlocks(section), typeOf = id => deckBlockType(blocks.find(block => block.some(entry => entry.cardId === id)));
    if (typeOf(deckReorderSelection.cardId) !== typeOf(cardId)) { showToast("リスト表示では、同じカードタイプの中で移動先を選んでください"); return; }
  }
  if (reorderDeckEntryWithinSection(section, deckReorderSelection.cardId, cardId)) {
    autoSaveEditingDeck();
    finishDeckReorderMode();
    showToast("並び替えました");
    renderDeckEditor();
  }
}

function startDeckReorderFromLongPress(button) {
  if (!deckDragState || deckDragState.button !== button) return;
  // An opened group closes while moving, so its front card stands for it.
  const { cardId, section } = button.dataset;
  const block = deckSectionBlocks(section).find(list => list.some(entry => entry.cardId === cardId));
  setDeckReorderMode(true, { cardId: block?.[0].cardId || cardId, section });
}

function attachDeckContentCardHandlers(button) {
  button.addEventListener("click", () => {
    document.activeElement?.blur?.();
    if (deckReorderMode) {
      handleDeckReorderClick(button);
      return;
    }
    if (suppressNextDeckCardClick) {
      suppressNextDeckCardClick = false;
      return;
    }
    if (button.dataset.deckGroup) { openDeckGroup(button.dataset.deckGroup); return; }
    openDeckEntryEditor(button.dataset.cardId, button.dataset.section);
  });
  button.addEventListener("pointerdown", event => {
    if (event.button && event.button !== 0) return;
    if (deckReorderMode) return;
    endDeckDrag();
    deckDragState = {
      button,
      startX: event.clientX,
      startY: event.clientY,
      timer: window.setTimeout(() => startDeckReorderFromLongPress(button), 450),
    };
  });
  button.addEventListener("pointermove", event => {
    if (!deckDragState) return;
    const dx = event.clientX - deckDragState.startX;
    const dy = event.clientY - deckDragState.startY;
    if (Math.hypot(dx, dy) > 18) endDeckDrag();
  });
  button.addEventListener("pointerup", endDeckDrag);
  button.addEventListener("pointercancel", endDeckDrag);
  button.addEventListener("contextmenu", event => event.preventDefault());
  button.addEventListener("dragstart", event => event.preventDefault());
}

function deckTypeGroup(card) {
  const type = String(card?.typeLine || card?.type_line || "");
  if (type.includes("Land")) return { key: "land", label: "Land" };
  if (type.includes("Creature")) return { key: "creature", label: "Creature" };
  if (type.includes("Artifact")) return { key: "artifact", label: "Artifact" };
  if (type.includes("Enchantment")) return { key: "enchantment", label: "Enchantment" };
  if (type.includes("Planeswalker")) return { key: "planeswalker", label: "Planeswalker" };
  if (type.includes("Instant")) return { key: "instant", label: "Instant" };
  if (type.includes("Sorcery")) return { key: "sorcery", label: "Sorcery" };
  if (type.includes("Battle")) return { key: "battle", label: "Battle" };
  return { key: "other", label: "Other" };
}

function compareDeckContents(current, other, resolve = cardForDeckEntry) {
  return ["main", "side"].map(section => {
    const groups = [];
    for (const [side, deck] of [["current", current], ["other", other]]) {
      for (const entry of deck.entries || []) {
        if (entry.section !== section) continue;
        const quantity = Number(entry.quantity);
        if (!Number.isFinite(quantity) || quantity <= 0) continue;
        const card = resolve(entry) || {};
        let row = groups.find(item => isSameOwnedCardName(item.card, card) ||
          (!item.card.name && !card.name && entry.cardId && item.cardId === entry.cardId));
        if (!row) { row = {card, cardId: entry.cardId, current: 0, other: 0}; groups.push(row); }
        row[side] += quantity;
      }
    }
    return {section, rows: groups.filter(row => row.current !== row.other).map(row => ({...row, difference: row.current - row.other}))};
  });
}

function renderDeckComparison() {
  const select = $("#deckCompareTarget"), result = $("#deckComparisonResult");
  const current = state.editingDeck;
  const selected = select.value;
  const targets = state.decks.filter(deck => deck.id !== current.id && deck.format === current.format);
  select.innerHTML = '<option value="">選択してください</option>' + targets.map(deck => `<option value="${esc(deck.id)}">${esc(deck.name)}</option>`).join("");
  select.value = targets.some(deck => deck.id === selected) ? selected : "";
  select.disabled = !targets.length;
  if (!select.value) { result.textContent = targets.length ? "比較するデッキを選んでください。" : "同じフォーマットの別のデッキがありません。"; return; }
  const other = structuredClone(targets.find(deck => deck.id === select.value));
  selectLatestDeckVersion(other);
  const differences = compareDeckContents(current, other);
  result.innerHTML = '<p>枚数の差は「このデッキ − 比較先」です。統率者・候補は比較対象に含みません。</p>' + differences.map(({section, rows}) => `<section><h4>${section === "main" ? "メインデッキ" : "サイドボード"}</h4>${rows.length ? `<div class="deck-comparison-scroll"><table><thead><tr><th scope="col">カード名</th><th scope="col">このデッキ</th><th scope="col">比較先</th><th scope="col">差</th></tr></thead><tbody>${rows.map(row => `<tr><th scope="row">${esc(nameOf(row.card) || "名前不明")}</th><td>${row.current}</td><td>${row.other}</td><td>${row.difference > 0 ? "+" : ""}${row.difference}</td></tr>`).join("")}</tbody></table></div>` : '<p class="muted">違いはありません。</p>'}</section>`).join("");
}

function renderDeckEditor() {
  const deck = state.editingDeck;
  queueMicrotask(renderDeckExportPreview);
  deck.format = els.deckFormat.value;
  normalizeDeckSectionsForFormat();
  syncCommanderOptions();
  const total = deck.entries.filter(entry => isDeckBuildSection(entry.section)).reduce((sum, entry) => sum + entry.quantity, 0);
  const missing = missingCount(deck);
  const lent = deckLentTotal(deck);
  els.deckCount.textContent = `${total}枚${lent ? `（抜き ${lent}枚）` : ""}`;
  els.deckMissing.textContent = missing ? `${missing}枚不足` : "不足なし";
  els.deckMissing.style.color = missing ? "#9b332f" : "";
  renderDeckStats();
  renderDeckMissingList();
  scheduleDeckTokenRefresh();
  renderDeckComparison();
  updateDeckReorderButton();

  renderDeckOwnedAddDialog();
  renderDeckSearchAddDialog();

  const mainEntries = deck.entries.filter(entry => entry.section === "main");
  const sideEntries = deck.entries.filter(entry => entry.section === "side");
  const commanderEntries = deck.entries.filter(entry => entry.section === "commander");
  const maybeEntries = deck.entries.filter(entry => entry.section === "maybe");
  const hasEntries = deck.entries.length > 0;
  els.deckCards.className = "deck-section-list";
  const displayParts = deckEntryDisplayParts([...(isCommanderDeck() ? commanderEntries : []), ...mainEntries, ...sideEntries, ...maybeEntries]);
  els.deckCards.innerHTML = hasEntries ? [
    isCommanderDeck() ? renderDeckSection("commander", commanderEntries, "統率者をここに追加できます", displayParts) : "",
    renderDeckSection("main", mainEntries, "", displayParts),
    renderDeckSection("side", sideEntries, "", displayParts),
    renderDeckSection("maybe", maybeEntries, "採用を悩んでいるカードをここに置けます", displayParts),
  ].join("") : '<div class="empty">「所持カードから追加」または「全カードから検索」から追加できます</div>';
  els.deckCards.querySelectorAll(".deck-content-card").forEach(button => {
    attachDeckContentCardHandlers(button);
  });
  updateDeckGroupsClose();
  refreshDeckLegality();
}

let deckOwnedRenderLimit = 50, deckOwnedRenderConditions = "";
function renderDeckOwnedAddDialog() {
  const keepScroll = els.deckOwnedAddDialog.open;
  const dialogForm = els.deckOwnedAddDialog.querySelector(".deck-add-dialog");
  const dialogScrollTop = keepScroll && dialogForm ? dialogForm.scrollTop : 0;
  if (keepScroll && els.deckCandidates.contains(document.activeElement)) document.activeElement.blur();
  const query = els.deckCardFilter.value.trim().toLowerCase();
  // Another search starts again from the first 50.
  const conditions = JSON.stringify([query, els.deckOwnedColor.value, els.deckOwnedMana.value, els.deckOwnedType.value, els.deckOwnedFavoriteGroup?.value || ""]);
  if (conditions !== deckOwnedRenderConditions) { deckOwnedRenderConditions = conditions; deckOwnedRenderLimit = 50; }
  const found = groupedOwnedDeckCards(query), candidates = found.slice(0, deckOwnedRenderLimit);
  $("#moreDeckOwnedCards").hidden = found.length <= candidates.length;
  $("#moreDeckOwnedCards").textContent = `さらに50件表示（${candidates.length} / ${found.length}件）`;
  updateDeckOwnedFilterSummary();
  els.deckCandidates.innerHTML = candidates.length ? candidates.map(({ card }) => deckOwnedChoiceButton(card)).join("") : '<span class="deck-search-empty">追加できる所持カードがありません</span>';
  els.deckCandidates.querySelectorAll("[data-owned-add-section]").forEach(button => {
    button.addEventListener("click", () => addOwnedToDeck(button.dataset.id, button.dataset.ownedAddSection));
  });
  els.deckCandidates.querySelectorAll(".deck-owned-choice").forEach(button => {
    button.addEventListener("click", () => openOwnedDeckCardEditor(button.dataset.id));
  });
  if (keepScroll) requestAnimationFrame(() => {
    if (dialogForm) dialogForm.scrollTop = dialogScrollTop;
  });
}

let deckSearchRenderLimit = 50;
function renderDeckSearchAddDialog() {
  els.deckGlobalSearchResults.innerHTML = state.deckSearchResults.slice(0, deckSearchRenderLimit).map((card, index) => `
    <button type="button" class="search-result" data-index="${index}">
      <img ${localizedImageAttrs(card)} src="${esc(imageOf(card))}" alt="" loading="lazy" decoding="async">
      <span><strong>${esc(nameOf(card))}</strong><small>${esc((card.set || "").toUpperCase())} #${esc(card.collector_number || "")} · 詳細とイラストを選択</small></span>
    </button>`).join("");
  $("#moreDeckSearchResults").hidden = state.deckSearchResults.length <= deckSearchRenderLimit;
  $("#moreDeckSearchResults").textContent = `さらに50件表示（${Math.min(deckSearchRenderLimit, state.deckSearchResults.length)} / ${state.deckSearchResults.length}件）`;
  els.deckGlobalSearchResults.querySelectorAll("button").forEach(button => button.addEventListener("click", () => openDeckSearchCard(Number(button.dataset.index))));
}

function openDeckOwnedAddDialog() {
  deckOwnedRenderLimit = 50;
  els.deckOwnedAddStatus.textContent = "";
  els.deckOwnedAddStatus.classList.remove("show");
  els.deckOwnedAdvancedPanel.hidden = true;
  els.openDeckOwnedAdvanced.setAttribute("aria-expanded", "false");
  syncCommanderOptions();
  renderDeckOwnedAddDialog();
  els.deckOwnedAddDialog.showModal();
}

function resetDeckSearchAddForm() {
  els.deckGlobalSearch.value = "";
  els.deckSearchMatch.value = "partial";
  els.deckSearchColor.value = "";
  els.deckSearchMana.value = "";
  els.deckSearchType.value = "";
  els.deckSearchSet.value = "";
  if (els.deckSearchSetIncludeExtras) els.deckSearchSetIncludeExtras.checked = false;
  for (const key of ["Language","OracleText","Format","Subtype","Rarity"]) { const input = $("#deckSearch"+key); if(input) input.value=key === "Language" ? state.defaultCardLanguage : ""; }
  if ($("#deckSearchColorMode")) $("#deckSearchColorMode").value="and";
  document.querySelectorAll("[data-deck-search-color]").forEach(input=>input.checked=false);
  updateDeckAdvancedSearchSummary();
  deckSearchRenderLimit = 50;
  state.deckSearchResults = [];
  els.deckGlobalSearchStatus.textContent = "";
  renderSetSelects();
  renderDeckSearchAddDialog();
}

function openDeckSearchAddDialog() {
  resetDeckSearchAddForm();
  syncCommanderOptions();
  renderDeckSearchAddDialog();
  els.deckSearchAddDialog.showModal();
}

function currentDeckEntry() {
  if (!state.editingDeckEntry) return null;
  const exact = state.editingDeck.entries.find(entry => entry.cardId === state.editingDeckEntry.cardId && entry.section === state.editingDeckEntry.section);
  if (exact) return exact;
  const reference = deckEntryReferenceCard();
  return state.editingDeck.entries.find(entry => entry.section === state.editingDeckEntry.section && deckEntryHasLook(entry, reference) && deckEntryIsPrint(entry, reference)) || null;
}

// Copies with another chosen 仕様・状態 are counted apart, like another version.
function deckEntryHasLook(entry, card) {
  return (cardForDeckEntry(entry)?.look || "") === (card?.look || "");
}

function deckEntriesForCurrentCard() {
  if (!state.editingDeckEntry) return [];
  const reference = deckEntryReferenceCard();
  return state.editingDeck.entries.filter(entry => entry.cardId === state.editingDeckEntry.cardId || deckEntryHasLook(entry, reference) && deckEntryIsPrint(entry, reference));
}

function deckEntryReferenceCard() {
  if (!state.editingDeckEntry) return null;
  const exact = state.editingDeck.entries.find(entry => entry.cardId === state.editingDeckEntry.cardId);
  if (exact) return cardForDeckEntry(exact);
  return state.editingDeckEntry.draftCard || state.collection.find(card => card.id === state.editingDeckEntry.cardId) || null;
}

function deckEntryForCurrentCardSection(section) {
  const entries = deckEntriesForCurrentCard().filter(entry => entry.section === section);
  return entries.find(entry => entry.cardId === state.editingDeckEntry.cardId) || entries[0] || null;
}

function currentDeckCardTemplate() {
  const entry = currentDeckEntry() || deckEntriesForCurrentCard()[0];
  if (entry) return { cardId: entry.cardId, card: entry.card || cardForDeckEntry(entry) };
  if (state.editingDeckEntry?.draftCard) return { cardId: state.editingDeckEntry.cardId, card: state.editingDeckEntry.draftCard };
  return null;
}

function openDeckEntryEditor(cardId, section) {
  state.editingDeckEntry = { cardId, section };
  $("#deckEntryOwnedVariants").open = false;
  renderDeckEntryEditor();
  els.deckEntryDialog.showModal();
}

function openOwnedDeckCardEditor(cardId) {
  const owned = state.collection.find(card => card.id === cardId);
  const existing = owned ? state.editingDeck.entries.find(entry => entry.cardId === cardId) || state.editingDeck.entries.find(entry => deckEntryIsPrint(entry, owned)) : state.editingDeck.entries.find(entry => entry.cardId === cardId);
  if (!existing && !owned) return;
  state.editingDeckEntry = existing
    ? { cardId: existing.cardId, section: existing.section }
    : { cardId, section: "main", draftCard: deckCardSnapshot(owned) };
  $("#deckEntryOwnedVariants").open = false;
  renderDeckEntryEditor();
  els.deckEntryDialog.showModal();
}

function deckEntryCurrentCard() {
  const entry = currentDeckEntry() || deckEntriesForCurrentCard()[0];
  return entry ? cardForDeckEntry(entry) : state.editingDeckEntry?.draftCard || null;
}

let copyDeckCard = null;
function updateCopyDeckTarget() {
  const deck = state.decks.find(item => item.id === $("#copyDeckTarget").value);
  const latest = deck ? structuredClone(deck) : null;
  if (latest) selectLatestDeckVersion(latest);
  const option = $("#copyDeckSection option[value=commander]");
  option.disabled = latest?.format !== "統率者戦";
  option.hidden = option.disabled;
  if (option.disabled && $("#copyDeckSection").value === "commander") $("#copyDeckSection").value = "main";
  $("#confirmCopyDeckCard").disabled = !deck;
}
function copyDeckTargets(decks, sourceId, format) {
  return decks.filter(deck => deck.id !== sourceId && (!format || deck.format === format))
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ja", { numeric: true }) || String(a.id).localeCompare(String(b.id)));
}
function renderCopyDeckTargets() {
  const decks = copyDeckTargets(state.decks, state.editingDeck.id, $("#copyDeckFormat").value);
  $("#copyDeckTarget").innerHTML = '<option value="">追加先を選択</option>' + decks.map(deck => `<option value="${esc(deck.id)}">${esc(deck.name)}（${esc(deck.format)}）</option>`).join("");
  $("#copyDeckStatus").textContent = decks.length ? "" : "該当する別デッキがありません。フォーマットを変更してください。";
  updateCopyDeckTarget();
}
function openCopyDeckCard() {
  const card = deckEntryCurrentCard();
  if (!card) return;
  copyDeckCard = deckCardSnapshot(card);
  $("#copyDeckCardName").textContent = nameOf(card);
  $("#copyDeckFormat").innerHTML = '<option value="">すべて</option>' + deckFormats().map(format => `<option value="${esc(format)}">${esc(format)}</option>`).join("");
  $("#copyDeckFormat").value = els.deckFormat.value || state.editingDeck.format || "";
  $("#copyDeckQuantity").value = "1";
  $("#copyDeckSection").value = "main";
  renderCopyDeckTargets();
  $("#copyDeckCardDialog").showModal();
}
function copyCardIntoDeck(target, card, quantity, section) {
  if (!Number.isSafeInteger(quantity) || quantity < 1) throw new Error("枚数は1以上の整数で指定してください");
  const deck = structuredClone(target);
  selectLatestDeckVersion(deck);
  if (!["main", "side", "maybe", "commander"].includes(section) || (section === "commander" && deck.format !== "統率者戦")) throw new Error("追加先を選び直してください");
  const existing = deck.entries.find(entry => entry.section === section && card.scryfallId && cardForDeckEntry(entry)?.scryfallId === card.scryfallId && (cardForDeckEntry(entry).look || "") === (card.look || ""));
  if (existing) existing.quantity = Number(existing.quantity || 0) + quantity;
  else deck.entries.push({ cardId: uid(), card: structuredClone(card), section, quantity });
  deck.updatedAt = Date.now();
  storeDeckVersion(deck);
  return deck;
}
async function confirmCopyDeckCard() {
  const button = $("#confirmCopyDeckCard");
  if (button.disabled) return;
  const target = state.decks.find(deck => deck.id === $("#copyDeckTarget").value);
  if (!target || target.id === state.editingDeck?.id || !copyDeckCard) return;
  button.disabled = true;
  try {
    const updated = copyCardIntoDeck(target, copyDeckCard, Number($("#copyDeckQuantity").value), $("#copyDeckSection").value);
    const index = state.decks.indexOf(target);
    state.decks[index] = updated;
    let saved;
    try { saved = await persist(["decks"]); }
    catch (error) { state.decks[index] = target; throw error; }
    if (!saved) { $("#copyDeckStatus").textContent = "別の画面で保存された内容があったため、この変更は保存していません。最新の内容を確認して、もう一度保存してください。"; return; }
    renderDecks();
    $("#copyDeckCardDialog").close();
    showInlineStatus(els.deckEntryCollectionStatus, `${updated.name}に${$("#copyDeckQuantity").value}枚追加しました`);
  } catch (error) {
    $("#copyDeckStatus").textContent = `追加できませんでした：${readableErrorMessage(error, `保存処理でエラーが発生しました（${error?.name || "不明"}）`)}`;
  } finally { button.disabled = false; }
}

async function setDeckCover(clear = false) {
  const deck = state.editingDeck;
  const card = deckEntryCurrentCard();
  const image = card?.image || "";
  if (!deck || (!clear && !image)) return;
  const previous = deck.coverImage;
  deck.coverImage = clear ? "" : image;
  try {
    await autoSaveEditingDeck();
    showInlineStatus(els.deckEntryCollectionStatus, clear ? "代表画像を解除しました" : "デッキの代表画像を保存しました");
  } catch {
    deck.coverImage = previous;
    const saved = state.decks.find(item => item.id === deck.id);
    if (saved) saved.coverImage = previous;
    renderDecks();
    showInlineStatus(els.deckEntryCollectionStatus, "代表画像を保存できませんでした");
  }
  $("#clearDeckCover").hidden = !deck.coverImage;
  if (clear || deck.coverImage !== image) return;
  // The choice is saved at once; a stand-in picture is then swapped for the real art. If the deck is closed before
  // that, the deck list still corrects it on screen.
  try {
    const url = await deckCoverReplacement(card);
    if (!url || state.editingDeck !== deck || deck.coverImage !== image) return;
    deck.coverImage = url;
    await autoSaveEditingDeck();
  } catch {}
}

function deckEntryCurrentScryfallId() {
  const card = deckEntryCurrentCard();
  return card?.scryfallId || card?.id || "";
}

function apiSeedFromDeckCard(card) {
  if (!card) return null;
  return {
    id: card.scryfallId || card.id || "",
    oracle_id: card.oracleId || card.oracle_id || "",
    name: card.name || card.printedName || "",
    lang: card.language || card.lang || "",
    printed_name: card.printedName || "",
    set: String(card.set || "").toLowerCase(),
    collector_number: card.collectorNumber || "",
    image: card.image || "",
    image_uris: card.image ? { normal: card.image } : undefined,
    type_line: card.typeLine || "",
    cmc: card.manaValue || 0,
    color_identity: card.colorIdentity || [],
  };
}

let deckVariantRequestId = 0;
let deckVariantRenderLimit = VARIANT_RENDER_LIMIT;
let deckShowNoLanguagePrints = false;
async function loadDeckEntryVariants() {
  const card = deckEntryCurrentCard();
  if (!card) return;
  const request = ++deckVariantRequestId;
  const lang = els.deckEntryVariantFilter.value;
  deckVariantRenderLimit = VARIANT_RENDER_LIMIT;
  deckShowNoLanguagePrints = false;
  state.deckEntryVariants = [];
  els.deckEntryVariantCount.textContent = "";
  els.deckEntryVariants.innerHTML = '<span class="muted">収録版を読み込み中…</span>';
  try {
    const variants = await fetchPrintsForLanguage(apiSeedFromDeckCard(card), lang);
    if (request !== deckVariantRequestId || !els.deckEntryVariantDialog.open) return;
    state.deckEntryVariants = variants;
    renderDeckEntryVariantGallery();
  } catch (error) {
    if (request === deckVariantRequestId && els.deckEntryVariantDialog.open) els.deckEntryVariants.textContent = readableErrorMessage(error, "収録版を読み込めませんでした。通信状態を確認してください");
  }
}

async function openDeckEntryVariantDialog() {
  const card = deckEntryCurrentCard();
  if (!state.editingDeckEntry || !card) return;
  const request = ++deckVariantRequestId;
  els.deckEntryVariantSetQuery.value = "";
  els.deckEntryVariantDialog.showModal();
  els.deckEntryVariantDialog.querySelector(".dialog-card")?.focus({ preventScroll: true });
  state.deckEntryVariants = [];
  els.deckEntryVariants.textContent = "カードの言語を確認中…";
  els.deckEntryVariantCount.textContent = "";
  els.deckEntryVariantFilter.disabled = true;
  let lang = card.language || card.lang;
  try {
    // Old deck snapshots did not store language. Resolve their actual print
    // instead of inferring it from the localized display name.
    if (!lang && /\/jp_/.test(card.image || "")) lang = "ja";
    if (!lang && card.scryfallId) {
      const result = await fetchScryfallCardsByIds([card.scryfallId]);
      if (result.ok) lang = result.data.data[0]?.lang;
    }
  } finally {
    if (request === deckVariantRequestId && els.deckEntryVariantDialog.open) {
      els.deckEntryVariantFilter.disabled = false;
      els.deckEntryVariantFilter.value = lang === "ja" ? "ja" : "en";
      await loadDeckEntryVariants();
    }
  }
}

function renderDeckEntryVariantGallery() {
  const setQuery = els.deckEntryVariantSetQuery.value.trim();
  const currentId = deckEntryCurrentScryfallId();
  const { variants, localized, missing } = japanesePrintView(filterPrintsBySetQuery(state.deckEntryVariants, setQuery), deckShowNoLanguagePrints);
  const visible = variants.slice(0, deckVariantRenderLimit);
  els.deckEntryVariantCount.textContent = `${localized.length}版${missing ? `（ほかに英語版の画像のみ ${missing}版）` : ""}`;
  const missingToggle = missing && visible.length === variants.length ? missingPrintToggle(missing, deckShowNoLanguagePrints) : "";
  const emptyText = variants.length ? "" : `<span class="muted variant-empty">${esc(emptyPrintListText(setQuery, missing))}</span>`;
  els.deckEntryVariants.innerHTML = emptyText + visible.map(card => `
    <button type="button" class="variant-option ${cardScryfallId(card) === currentId ? "selected" : ""}" data-id="${esc(card.id)}" aria-label="${esc(nameOf(card))} ${(card.set || "").toUpperCase()} ${card.collector_number || ""}">
      <img ${localizedImageAttrs(card)} src="${esc(imageOf(card))}" alt="" loading="lazy" decoding="async"><span>${cardLanguageMark(card.lang)} · ${esc((card.set || "").toUpperCase())} #${esc(card.collector_number || "")}${stampName(card) ? `<small>${stampName(card)}版</small>` : ""}${card._noLanguagePrint ? "<small>日本語版の画像なし</small>" : ""}</span>
    </button>`).join("") + (visible.length < variants.length ? '<button type="button" class="variant-option" data-more>さらに表示</button>' : "") + missingToggle;
  els.deckEntryVariants.querySelector("[data-variant-missing]")?.addEventListener("click", event => {
    deckShowNoLanguagePrints = event.currentTarget.dataset.variantMissing === "show";
    renderDeckEntryVariantGallery();
  });
  els.deckEntryVariants.querySelectorAll("button[data-id]").forEach(button => button.addEventListener("click", () => {
    const card = state.deckEntryVariants.find(item => item.id === button.dataset.id);
    if (!card) return;
    if (isShownDeckVersion(card)) els.deckEntryVariantDialog.close();
    else chooseDeckEntryVariant(card);
  }));
  els.deckEntryVariants.querySelector("[data-more]")?.addEventListener("click", () => {
    deckVariantRenderLimit += VARIANT_RENDER_LIMIT;
    renderDeckEntryVariantGallery();
  });
}

// The version already open, also when its copies came from the collection. Tapping it goes back with nothing changed.
function isShownDeckVersion(card) {
  const shown = deckEntryCurrentCard();
  return Boolean(shown) && cardScryfallId(card) === cardScryfallId(shown) && cardLanguage(card) === cardLanguage(shown);
}

// Picking another version asks what to do with the copies already in the deck: change them all, keep them and add the
// new one beside them, or change only some. A single copy in a Commander deck (one of each) is just changed.
let deckVariantChoice = null;
function chooseDeckEntryVariant(card, newCardId = `scryfall-${card?.id}`) {
  const entry = currentDeckEntry(), quantity = Number(entry?.quantity || 0);
  // A chosen 仕様・状態 stays with the copies, unless the new version was not printed in that 仕様.
  const look = card && newCardId === `scryfall-${card.id}` ? deckEntryReferenceCard()?.look || "" : "";
  if (look) {
    const [finish, condition] = look.split("|"), made = Array.isArray(card.finishes) && card.finishes.length ? card.finishes : null;
    card = withDeckLook(card, `${!made || made.includes(finish === "normal" ? "nonfoil" : finish) ? finish : defaultCardFinish(card)}|${condition}`);
    newCardId = deckLookCardId(newCardId, card.look);
  }
  if (!card) return;
  if (entry?.cardId === newCardId) {
    if (els.deckEntryVariantDialog.open) els.deckEntryVariantDialog.close();
    return;
  }
  if (!quantity) { openDeckEntryVariantDraft(card, newCardId); return; }
  if (quantity === 1 && isCommanderDeck()) { replaceDeckEntryVariant(card, newCardId); return; }
  deckVariantChoice = { card, newCardId };
  const edition = item => `${String(item?.set || "").toUpperCase()} #${item?.collectorNumber || item?.collector_number || ""}`, old = cardForDeckEntry(entry);
  $("#deckVariantUseCards").innerHTML = [["今", old], ["選んだ版", card]].map(([label, item]) => `<figure><img ${localizedImageAttrs(item)} src="${esc(imageOf(item) || item?.image || "")}" alt=""><figcaption>${label}<small>${esc(edition(item))}</small></figcaption></figure>`).join('<b aria-hidden="true">→</b>');
  $("#deckVariantUseNow").textContent = `${sectionLabel(entry.section)}に${quantity}枚入っています`;
  $("#deckVariantKeep").innerHTML = `元の${quantity}枚は残して、選んだ版も入れる<small>0枚で開くので、入れたいところの＋を押します</small>`;
  // 全部変える also changes the same version in the other sections, as it always has.
  const total = state.editingDeck.entries.filter(item => item.cardId === entry.cardId).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  $("#deckVariantAll").textContent = total > quantity ? `ほかの区分も含めて${total}枚とも変える` : quantity === 1 ? "イラストを変える" : `${quantity}枚とも変える`;
  $("#deckVariantSome").hidden = quantity < 2;
  $("#deckVariantSomeAmount").innerHTML = Array.from({ length: Math.min(quantity, 100) - 1 }, (_, index) => `<option value="${index + 1}">${index + 1}枚だけ</option>`).join("");
  $("#deckVariantUseDialog").showModal();
}
function finishDeckVariantChoice(use) {
  const choice = deckVariantChoice;
  $("#deckVariantUseDialog").close();
  if (!choice) return;
  if (use === "keep") openDeckEntryVariantDraft(choice.card, choice.newCardId);
  else replaceDeckEntryVariant(choice.card, choice.newCardId, use === "some" ? Number($("#deckVariantSomeAmount").value) : 0);
}
// Opens another version without touching the copies already there. It starts at 0 in every section, since only the user
// knows where it goes: ＋ puts it in. A version the deck already has opens with its own counts.
function openDeckEntryVariantDraft(card, newCardId) {
  const active = state.editingDeckEntry;
  if (!active || !card) return;
  state.editingDeckEntry = { cardId: newCardId, section: active.section, draftCard: deckCardSnapshot(card), beside: active.beside || active.cardId };
  renderDeckEntryEditor();
  if (els.deckEntryVariantDialog.open) els.deckEntryVariantDialog.close();
  showToast(deckEntriesForCurrentCard().length ? "この版はすでにデッキにあります。＋と－で枚数を変えられます" : "まだ0枚です。入れたいところの＋を押してください");
}
// Moves some copies of the open entry to another version; the rest stay as they are.
function splitDeckEntryVariant(card, newCardId, amount) {
  const entry = currentDeckEntry();
  if (!entry || !card || entry.cardId === newCardId) return;
  const entries = state.editingDeck.entries, target = entries.find(item => item.cardId === newCardId && item.section === entry.section);
  entry.quantity = Number(entry.quantity) - amount;
  if (target) target.quantity = Number(target.quantity || 0) + amount;
  else entries.splice(entries.indexOf(entry) + 1, 0, { cardId: newCardId, card: deckCardSnapshot(card), section: entry.section, quantity: amount });
  state.editingDeckEntry = { cardId: newCardId, section: entry.section };
  autoSaveEditingDeck();
  renderDeckEditor(); renderDeckEntryEditor();
  if (els.deckEntryVariantDialog.open) els.deckEntryVariantDialog.close();
  showToast(`${amount}枚だけイラストを変更しました`);
}
function replaceDeckEntryVariant(card, newCardId = `scryfall-${card?.id}`, amount = 0) {
  if (amount > 0 && amount < Number(currentDeckEntry()?.quantity || 0)) { splitDeckEntryVariant(card, newCardId, amount); return; }
  const active = state.editingDeckEntry;
  if (!active || !card) return;
  const oldCardId = active.cardId;
  const snapshot = deckCardSnapshot(card);
  state.editingDeck.entries.forEach(entry => {
    if (entry.cardId === oldCardId) {
      entry.cardId = newCardId;
      entry.card = snapshot;
    }
  });
  const merged = [];
  state.editingDeck.entries.forEach(entry => {
    const existing = merged.find(item => item.cardId === entry.cardId && item.section === entry.section);
    if (existing) { existing.quantity += Number(entry.quantity || 0); if (entry.front) existing.front = true; }
    else merged.push(entry);
  });
  state.editingDeck.entries = merged;
  const nextEntry = state.editingDeck.entries.find(entry => entry.cardId === newCardId && entry.section === active.section)
    || state.editingDeck.entries.find(entry => entry.cardId === newCardId);
  state.editingDeckEntry = nextEntry ? { cardId: newCardId, section: nextEntry.section } : null;
  autoSaveEditingDeck();
  renderDeckEditor();
  if (state.editingDeckEntry) renderDeckEntryEditor();
  renderDeckEntryVariantGallery();
  if (els.deckEntryVariantDialog.open) els.deckEntryVariantDialog.close();
  showToast("デッキ内カードのイラストを変更しました");
}

// 仕様 and 状態 of a deck's copies. Until the user picks them, the owned copies decide what is shown. A choice is kept in
// the entry's own copy of the card as its look ("foil|SP") and in its ID, so copies of one print that differ are
// separate entries, as different versions are.
const DECK_FINISH_LABELS = { normal: "通常", foil: "Foil", etched: "Etched" };
function deckLookLabel(look) {
  const [finish, condition] = look.split("|");
  return look ? `${DECK_FINISH_LABELS[finish]}・${condition}` : "所持カードに合わせた表示";
}
function deckLookCardId(cardId, look) {
  return String(cardId).split("~")[0] + (look ? `~${look}` : "");
}
function withDeckLook(card, look) {
  const { look: _look, finish: _finish, condition: _condition, ...plain } = card;
  const [finish, condition] = look.split("|");
  return look ? { ...plain, look, finish, condition } : plain;
}
// What the open copies look like now: the chosen look, else the one their tile takes from the owned copies.
function shownDeckLook() {
  const card = deckEntryCurrentCard();
  if (card?.look) return card.look;
  const entry = currentDeckEntry() || deckEntriesForCurrentCard()[0];
  const shown = (entry && deckEntryDisplayParts(state.editingDeck.entries, "split").get(`${entry.section}\n${entry.cardId}`)?.[0].card) || card;
  return `${cardFinishKind(shown) || "normal"}|${normalizeCardCondition(shown?.condition || "NM")}`;
}
// Gives the open copies a look: all of them, or `amount` of one section. Copies that already look so are joined.
function applyDeckLook(look, section = "", amount = 0) {
  const deck = state.editingDeck, active = state.editingDeckEntry, template = currentDeckCardTemplate();
  if (!active || !template) return;
  const moved = section ? [deckEntryForCurrentCardSection(section)].filter(Boolean) : deckEntriesForCurrentCard();
  if (!moved.length) {
    // Still at 0 copies: only what ＋ will add changes.
    state.editingDeckEntry = { ...active, cardId: deckLookCardId(template.cardId, look), draftCard: withDeckLook(template.card, look) };
    renderDeckEntryEditor();
    return;
  }
  let shown = null;
  for (const entry of moved) {
    const quantity = Number(entry.quantity || 0), take = amount > 0 && amount < quantity ? amount : quantity;
    const lot = state.collection.find(item => item.id === entry.cardId);
    const card = withDeckLook(lot || !entry.card ? deckCardSnapshot(lot || {}) : entry.card, look), cardId = deckLookCardId(entry.cardId, look);
    const target = deck.entries.find(item => item !== entry && item.section === entry.section && (item.cardId === cardId || deckEntryHasLook(item, card) && deckEntryIsPrint(item, card)));
    const oldKey = deckLentKey(entry.section, entry.cardId), lent = Number(deck.lent?.[oldKey] || 0);
    let result = target;
    if (target) {
      target.quantity = Number(target.quantity || 0) + take;
      if (take === quantity) {
        if (entry.front) target.front = true;
        deck.entries = deck.entries.filter(item => item !== entry);
      }
    } else if (take === quantity) {
      entry.cardId = cardId; entry.card = card;
      result = entry;
    } else {
      result = { cardId, card, section: entry.section, quantity: take };
      deck.entries.splice(deck.entries.indexOf(entry) + 1, 0, result);
    }
    if (take < quantity) entry.quantity = quantity - take;
    else if (lent) {
      // The copies taken out of a 型崩れ deck go with the entry.
      const key = deckLentKey(result.section, result.cardId);
      delete deck.lent[oldKey];
      deck.lent[key] = Number(deck.lent[key] || 0) + lent;
    }
    if (!shown || result.section === active.section) shown = result;
  }
  state.editingDeckEntry = { cardId: shown.cardId, section: shown.section };
  autoSaveEditingDeck();
  renderDeckEditor(); renderDeckEntryEditor();
  showToast(`${amount ? `${amount}枚だけ` : ""}${look ? `${deckLookLabel(look)}に変更しました` : "所持カードに合わせた表示に戻しました"}`);
}
// Puts more copies with this look into a section; the copies already in the deck stay as they are.
function addDeckLookCopies(look, section, amount) {
  const template = currentDeckCardTemplate(), entries = state.editingDeck.entries;
  if (!template || !(amount > 0)) return;
  const lot = state.collection.find(item => item.id === template.cardId);
  const card = withDeckLook(lot ? deckCardSnapshot(lot) : template.card, look), cardId = deckLookCardId(template.cardId, look);
  let entry = entries.find(item => item.section === section && (item.cardId === cardId || deckEntryHasLook(item, card) && deckEntryIsPrint(item, card)));
  if (entry) entry.quantity = Number(entry.quantity || 0) + amount;
  else {
    entry = { cardId, card, section, quantity: amount };
    const beside = deckEntryForCurrentCardSection(section);
    entries.splice(beside ? entries.indexOf(beside) + 1 : entries.length, 0, entry);
  }
  state.editingDeckEntry = { cardId: entry.cardId, section };
  autoSaveEditingDeck();
  renderDeckEditor(); renderDeckEntryEditor();
  showToast(`${sectionLabel(section)}に${look ? deckLookLabel(look) : "指定なし"}を${amount}枚入れました`);
}
// Copies that already have a chosen look are never changed without asking, even a single one: the user may want the new
// look beside them. A first choice for one copy, going back to the owned look, and a Commander deck's one copy just change.
let deckLookChoice = null;
function chooseDeckLook(field, value) {
  let look = "";
  if (value) {
    const [finish, condition] = shownDeckLook().split("|");
    look = field === "finish" ? `${value}|${condition}` : `${finish}|${value}`;
  }
  const current = deckEntryReferenceCard()?.look || "";
  if (look === current) return;
  const entries = deckEntriesForCurrentCard(), total = entries.reduce((sum, entry) => sum + Number(entry.quantity || 0), 0);
  if (!total || total === 1 && (!current || !look || isCommanderDeck())) { applyDeckLook(look); return; }
  deckLookChoice = look;
  $("#deckLookUseTitle").textContent = look ? `${deckLookLabel(look)}をどうしますか？` : "所持カードに合わせる枚数";
  $("#deckLookUseNow").textContent = `${current ? `${deckLookLabel(current)}が` : ""}${entries.map(entry => `${sectionLabel(entry.section)}に${entry.quantity}枚`).join("・")}入っています`;
  $("#deckLookAll").textContent = total === 1 ? "今の1枚を変える" : `${total}枚とも変える`;
  $("#deckLookSome").hidden = total < 2;
  $("#deckLookAdd").hidden = !look;
  const section = state.editingDeckEntry.section;
  $("#deckLookAddAmount").innerHTML = [section, ...["main", "side", "maybe"].filter(item => item !== section)]
    .flatMap(item => (item === "commander" ? [1] : [1, 2, 3, 4]).map(amount => `<option value="${item}|${amount}">${esc(sectionLabel(item))}に${amount}枚</option>`)).join("");
  $("#deckLookSomeAmount").innerHTML = entries.flatMap(entry => Array.from({ length: Math.min(Number(entry.quantity || 0), 100) }, (_, index) => index + 1)
    .filter(amount => amount < total).map(amount => `<option value="${esc(entry.section)}|${amount}">${esc(sectionLabel(entry.section))}の${amount}枚だけ</option>`)).join("");
  $("#deckLookUseDialog").showModal();
}
function finishDeckLookChoice(use) {
  const look = deckLookChoice;
  $("#deckLookUseDialog").close();
  if (look == null) return;
  const [section, amount] = $(use === "add" ? "#deckLookAddAmount" : "#deckLookSomeAmount").value?.split("|") || [];
  if (use === "add") addDeckLookCopies(look, section, Number(amount));
  else if (use === "some") applyDeckLook(look, section, Number(amount));
  else applyDeckLook(look);
}
function renderDeckEntryLook(card) {
  const look = card?.look || "", [finish, condition] = look.split("|");
  $("#deckEntryFinish").value = look ? finish : "";
  $("#deckEntryCondition").value = look ? condition : "";
  const same = entry => isDeckBuildSection(entry.section) && deckEntryIsPrint(entry, card);
  const others = card ? state.editingDeck.entries.filter(entry => same(entry) && !deckEntryHasLook(entry, card)) : [];
  const note = $("#deckEntryLookNote"), lines = [];
  if (look && card.scryfallId) {
    const owned = state.collection.filter(item => item.scryfallId === card.scryfallId && (cardFinishKind(item) || "normal") === finish && normalizeCardCondition(item.condition) === condition).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    lines.push(`${deckLookLabel(look)}の所持は${owned}枚です`);
  }
  if (others.length) {
    const counts = new Map();
    others.forEach(entry => { const other = cardForDeckEntry(entry).look, label = other ? deckLookLabel(other) : "指定なし"; counts.set(label, (counts.get(label) || 0) + Number(entry.quantity || 0)); });
    lines.push(`同じ版の別の仕様・状態：${[...counts].map(([label, count]) => `${label} ${count}枚`).join("、")}`);
  }
  note.hidden = !lines.length;
  note.textContent = lines.join("。");
}

// The Japanese image swap runs only when data-japanese-image changes, so the picture is reset only when the card
// itself changes; resetting src on every redraw (count change, reopening the same card) left the English placeholder.
function setDeckEntryImage(card) {
  let request = "";
  if (card && prefersJapaneseDisplay(card)) {
    const holder = document.createElement("div");
    holder.innerHTML = `<img ${localizedImageAttrs(card)}>`;
    request = holder.firstElementChild.getAttribute("data-japanese-image") || "";
  }
  const key = `${card?.image || ""}\n${request}`;
  if (els.deckEntryImage.dataset.imageKey === key) return;
  els.deckEntryImage.dataset.imageKey = key;
  els.deckEntryImage.removeAttribute("data-japanese-image");
  els.deckEntryImage.style.visibility = "";
  els.deckEntryImage.src = card?.image || "";
  if (request) els.deckEntryImage.setAttribute("data-japanese-image", request);
}

function renderDeckEntryEditor() {
  const entry = currentDeckEntry() || deckEntriesForCurrentCard()[0];
  const template = currentDeckCardTemplate();
  if (!entry && !template) { els.deckEntryDialog.close(); return; }
  if (entry) state.editingDeckEntry = { cardId: entry.cardId, section: entry.section };
  const card = entry ? cardForDeckEntry(entry) : template.card;
  const owned = entry ? ownedQuantityForEntry(entry) : ownedQuantityForDeckCard(card);
  const deckTotalForCard = state.editingDeck.entries.filter(item => isDeckBuildSection(item.section) && deckEntryIsPrint(item, card)).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  setDeckEntryImage(card);
  $("#setDeckCover").disabled = !card?.image;
  $("#clearDeckCover").hidden = !state.editingDeck?.coverImage;
  els.deckEntryImage.alt = card ? nameOf(card) : "削除済みカード";
  els.deckEntrySet.textContent = `${card?.set || ""} #${card?.collectorNumber || ""}${stampName(card) ? ` · ${stampName(card)}版` : ""}`;
  els.deckEntryName.textContent = card ? nameOf(card) : "削除済みカード";
  els.deckEntryOwned.textContent = `所持 ${owned}枚・デッキ ${deckTotalForCard}枚${deckTotalForCard > owned ? `・${deckTotalForCard - owned}枚不足` : "・不足なし"}`;
  const legality = deckCardStatus(card, state.editingDeck?.format), legalityNote = $("#deckEntryLegality");
  const bannedSince = banSinceText(FORMAT_LEGALITY_KEYS[state.editingDeck?.format], deckLegalityName(card));
  legalityNote.hidden = !["banned", "not_legal"].includes(legality);
  legalityNote.textContent = legality === "banned" ? `${state.editingDeck.format}で禁止されています${bannedSince ? `（${bannedSince}から）` : ""}` : `${state.editingDeck?.format || ""}では使えないカードです（使用可能なセットに収録なし）`;
  const changer = isCommanderDeck() && legalityNote.hidden ? gameChangerCategory({ ...card, name: deckLegalityName(card) }, savedGameChangers()?.rows || null) : "";
  $("#deckEntryGameChanger").hidden = !changer;
  $("#deckEntryGameChanger").textContent = `ゲームチェンジャーです（${changer}）`;
  syncCommanderOptions();
  els.deckEntrySection.value = entry?.section || state.editingDeckEntry?.section || "main";
  els.deckEntryQuantity.value = entry?.quantity || 1;
  els.mainDeckEntryQuantity.value = deckEntryForCurrentCardSection("main")?.quantity || 0;
  els.sideDeckEntryQuantity.value = deckEntryForCurrentCardSection("side")?.quantity || 0;
  els.commanderDeckEntryQuantity.value = deckEntryForCurrentCardSection("commander")?.quantity || 0;
  els.maybeDeckEntryQuantity.value = deckEntryForCurrentCardSection("maybe")?.quantity || 0;
  const commanderRow = document.querySelector('[data-section-row="commander"]');
  if (commanderRow) commanderRow.hidden = !isCommanderDeck();
  const blocks = entry ? deckSectionBlocks(entry.section) : [], blockIndex = blocks.findIndex(list => list.includes(entry)), block = blocks[blockIndex] || [];
  const inBlock = block.indexOf(entry);
  els.removeDeckEntry.disabled = !entry;
  els.moveDeckEntryUp.disabled = deckBlockNeighbor(blocks, blockIndex, -1) < 0 && inBlock <= 1;
  els.moveDeckEntryDown.disabled = blockIndex < 0 || deckBlockNeighbor(blocks, blockIndex, 1) < 0 && (inBlock === 0 || inBlock === block.length - 1);
  $("#setDeckGroupFront").hidden = block.length < 2;
  $("#setDeckGroupFront").disabled = inBlock === 0;
  $("#setDeckGroupFront").textContent = inBlock === 0 ? "まとめ表示の代表です" : "まとめ表示の代表にする";
  renderDeckEntryLook(card);
  renderDeckEntryRemoveChoices();
  renderDeckEntryOwnedVariants(entry, card);
  renderDeckEntryLentRows();
}

function renderDeckEntryLentRows() {
  const box = $("#deckEntryLentRows");
  const deck = state.editingDeck;
  const rows = deck?.broken === true ? DECK_LEND_SECTIONS.filter(section => section !== "commander" || isCommanderDeck())
    .map(section => deckEntryForCurrentCardSection(section)).filter(entry => entry && Number(entry.quantity || 0) > 0) : [];
  box.hidden = !rows.length;
  box.innerHTML = rows.map(entry => {
    const lent = deckLentQuantity(deck, entry);
    const label = sectionLabel(entry.section);
    return `<div class="deck-section-quantity-row deck-lent-row"><b>${esc(label)}から抜く</b><button type="button" data-lent-section="${esc(entry.section)}" data-lent-step="-1" aria-label="${esc(label)}から抜いている枚数を1枚減らす" ${lent <= 0 ? "disabled" : ""}>−</button><output aria-live="polite">${lent}</output><button type="button" data-lent-section="${esc(entry.section)}" data-lent-step="1" aria-label="${esc(label)}から抜いている枚数を1枚増やす" ${lent >= Number(entry.quantity || 0) ? "disabled" : ""}>＋</button></div>`;
  }).join("");
}

// Lending is not an edit of the deck's cards: only deck.lent changes, and the deck's 更新日 stays as it was.
function setDeckEntryLent(section, value) {
  const deck = state.editingDeck;
  const entry = deckEntryForCurrentCardSection(section);
  if (deck?.broken !== true || !entry) return;
  const next = Math.max(0, Math.min(Number(entry.quantity || 0), Math.floor(value)));
  const lent = { ...(deck.lent || {}) };
  const key = deckLentKey(section, entry.cardId);
  if (next) lent[key] = next; else delete lent[key];
  deck.lent = lent;
  const saved = state.decks.find(item => item.id === deck.id);
  if (saved) { saved.lent = structuredClone(lent); persist(["decks"]); }
  renderDeckEditor();
  renderDeckEntryLentRows();
  renderDecks();
}

// Other owned lots of the same card (any language, art or finish) that this deck entry can switch to.
function deckEntryOwnedAlternatives(entry, card, collection) {
  if (!entry || !card) return [];
  return collection.filter(item => item.id !== entry.cardId && Number(item.quantity || 0) > 0 && isSameOwnedCardName(card, item));
}

function renderDeckEntryOwnedVariants(entry, card) {
  const panel = $("#deckEntryOwnedVariants");
  const lots = deckEntryOwnedAlternatives(entry, card, state.collection);
  panel.hidden = !lots.length;
  $("#deckEntryOwnedVariantCount").textContent = lots.length ? `${lots.length}種` : "";
  $("#deckEntryOwnedVariantList").innerHTML = lots.map(lot => {
    const finish = cardFinishKind(lot) ? (cardFinishKind(lot) === "foil" ? " · Foil" : " · Etched") : "";
    const language = cardLanguageMark(lot.language);
    return `<button type="button" class="variant-option" data-owned-variant="${esc(lot.id)}" aria-label="${esc(`${nameOf(lot)} ${lot.set || ""} ${lot.collectorNumber || ""}${finish} 所持${Number(lot.quantity || 0)}枚に変更`)}">
      <img ${localizedImageAttrs(lot)} src="${esc(lot.image || "")}" alt="" loading="lazy" decoding="async"><span>${language} · ${esc(lot.set || "")} #${esc(lot.collectorNumber || "")}${finish}${stampName(lot) ? `・${stampName(lot)}` : ""}<br>所持${Number(lot.quantity || 0)}枚</span>
    </button>`;
  }).join("");
}

function collectionLanguageForDeckCard(card) {
  if (card?.language) return card.language;
  if (card?.lang) return card.lang;
  return isJapanese(card?.printedName || card?.jpName || "") ? "ja" : "en";
}

function collectionCardFromDeckCard(card) {
  const language = collectionLanguageForDeckCard(card);
  return {
    id: uid(),
    scryfallId: card.scryfallId || card.id || "",
    oracleId: card.oracleId || card.oracle_id || "",
    name: card.name || card.printedName || "",
    printedName: card.printedName || card.printed_name || nameOf(card),
    set: (card.set || "").toUpperCase(),
    setName: card.setName || card.set_name || "",
    collectorNumber: card.collectorNumber || card.collector_number || "",
    typeLine: card.typeLine || card.type_line || "",
    printedTypeLine: card.printedTypeLine || card.printed_type_line || "",
    image: imageOf(card),
    manaCost: card.manaCost || card.mana_cost || "",
    manaValue: Number(card.manaValue ?? card.cmc ?? 0),
    colors: card.colors || [],
    colorIdentity: card.colorIdentity || card.color_identity || card.colors || [],
    finishes: Array.isArray(card.finishes) ? card.finishes : [],
    foil: card.foil === true,
    nonfoil: card.nonfoil === true,
    metadataVersion: 1,
    legalities: card.legalities || null,
    priceUsd: card.priceUsd || card.prices?.usd || null,
    priceUsdFoil: card.priceUsdFoil || card.prices?.usd_foil || null,
    priceUsdEtched: card.priceUsdEtched || card.prices?.usd_etched || null,
    priceUsdSource: card.priceUsdSource || (card.prices?.usd ? "scryfall" : ""),
    priceUsdFoilSource: card.priceUsdFoilSource || (card.prices?.usd_foil ? "scryfall" : ""),
    priceUsdEtchedSource: card.priceUsdEtchedSource || (card.prices?.usd_etched ? "scryfall" : ""),
    priceUsdFromEnglish: Boolean(card.priceUsdFromEnglish),
    priceUsdFoilFromEnglish: Boolean(card.priceUsdFoilFromEnglish),
    priceUsdEtchedFromEnglish: Boolean(card.priceUsdEtchedFromEnglish),
    priceUpdatedAt: card.priceUpdatedAt || Date.now(),
    quantity: 1,
    condition: card.look ? card.condition : "NM",
    finish: card.look ? card.finish : defaultCardFinish(card),
    language,
    location: "",
    favorite: false,
    favoriteGroupIds: [],
    addedAt: Date.now(),
  };
}

function addCurrentDeckEntryToCollection() {
  // A version still at 0 copies in the deck can be added to the owned cards too.
  const inDeck = currentDeckEntry() || deckEntriesForCurrentCard()[0], entry = inDeck || currentDeckCardTemplate();
  if (!entry) return;
  const card = inDeck ? cardForDeckEntry(entry) : entry.card;
  if (!card) return;
  const incoming = collectionCardFromDeckCard(card);
  const exactEntryLot = state.collection.find(item => item.id === entry.cardId);
  const matchingLot = exactEntryLot || state.collection.find(item =>
    incoming.scryfallId
      ? item.scryfallId === incoming.scryfallId && normalizeCardCondition(item.condition) === incoming.condition && item.finish === incoming.finish && item.language === incoming.language && !item.location
      : item.name === incoming.name && item.printedName === incoming.printedName && item.set === incoming.set && item.collectorNumber === incoming.collectorNumber && normalizeCardCondition(item.condition) === incoming.condition && item.finish === incoming.finish && item.language === incoming.language && !item.location
  );
  const lot = matchingLot || incoming;
  if (matchingLot) {
    matchingLot.quantity = Number(matchingLot.quantity || 0) + 1;
  } else {
    state.collection.unshift(incoming);
  }
  if (inDeck && !incoming.scryfallId && !card.look && entry.cardId !== lot.id) {
    state.editingDeck.entries.forEach(item => {
      if (item.cardId === entry.cardId) item.cardId = lot.id;
    });
    state.editingDeckEntry = { cardId: lot.id, section: entry.section };
  }
  persist();
  renderCollection();
  renderDeckEditor();
  renderDeckEntryEditor();
  hydrateEnglishPriceFallbacks();
  const note = inDeck ? "" : "。デッキには0枚です。入れるときは＋を押してください";
  showInlineStatus(els.deckEntryCollectionStatus, `${nameOf(card)}を所持カードに1枚追加しました${note}`);
  showToast(`所持カードに1枚追加しました${note}`);
}

// 所持カードから1枚削除: only owned lots of the very printing shown. Lots that differ in finish, language or condition
// are separate; with more than one, the user picks which to reduce.
function deckEntryOwnedLots(entry, collection) {
  const card = collection.find(item => item.id === entry?.cardId) || entry?.card;
  return entry ? collection.filter(item => Number(item.quantity || 0) > 0 && (item.id === entry.cardId || (card?.scryfallId && item.scryfallId === card.scryfallId))) : [];
}
function takeOneOwnedCopy(collection, lotId) {
  const index = collection.findIndex(item => item.id === lotId);
  if (index < 0) return null;
  const lot = structuredClone(collection[index]);
  const left = Math.max(0, Number(lot.quantity || 0) - 1);
  if (left) collection[index].quantity = left; else collection.splice(index, 1);
  return { lot, index, left };
}
function putBackOwnedCopy(collection, { lot, index }) {
  const current = collection.find(item => item.id === lot.id);
  if (current) current.quantity = Number(current.quantity || 0) + 1;
  else collection.splice(Math.min(index, collection.length), 0, { ...structuredClone(lot), quantity: 1 });
}
// A deck entry shows its owned lot while there is one. Once the last copy goes, the entry (in every deck, saved version
// and merge backup) keeps the same card through its own copy of the card's data.
function keepDeckEntriesOfRemovedLot(decks, lot) {
  const visit = deck => {
    if (!deck) return;
    for (const entry of deck.entries || []) {
      if (entry.cardId === lot.id && (!entry.card || entry.card.scryfallId !== lot.scryfallId)) entry.card = deckCardSnapshot(lot);
    }
    for (const version of deck.versions || []) { visit(version); visit(version.draft); }
    visit(deck.mergeUndo?.target);
    visit(deck.mergeUndo?.source);
  };
  decks.forEach(visit);
}
function ownedLotLabel(lot) {
  const finish = cardFinishKind(lot);
  return [`${String(lot.set || "").toUpperCase()} #${lot.collectorNumber || ""}`, cardLanguageLabel(lot.language), finish === "foil" ? "Foil" : finish === "etched" ? "Etched" : "", normalizeCardCondition(lot.condition), lot.location || ""].filter(Boolean).join("・");
}
let removedOwnedCopy = null;
function currentDeckEntryOwnedLots() {
  const template = currentDeckCardTemplate();
  return deckEntryOwnedLots(currentDeckEntry() || deckEntriesForCurrentCard()[0] || template, state.collection);
}
function renderDeckEntryRemoveChoices(open = false) {
  const lots = currentDeckEntryOwnedLots(), box = $("#deckEntryRemoveChoices");
  $("#removeDeckEntryFromCollection").disabled = !lots.length;
  $("#removeDeckEntryFromCollection").setAttribute("aria-expanded", String(open && lots.length > 1));
  box.hidden = !open || lots.length < 2;
  box.innerHTML = box.hidden ? "" : `<p>どれを1枚減らしますか？</p>${lots.map(lot => `<button type="button" class="ghost" data-remove-lot="${esc(lot.id)}">${esc(ownedLotLabel(lot))}<small>所持${Number(lot.quantity || 0)}枚</small></button>`).join("")}`;
}
function removeCurrentDeckEntryFromCollection() {
  const lots = currentDeckEntryOwnedLots();
  if (lots.length === 1) removeOwnedCopyFromDeckEntry(lots[0].id);
  else {
    renderDeckEntryRemoveChoices($("#deckEntryRemoveChoices").hidden);
    $("#deckEntryRemoveChoices").scrollIntoView({ block: "nearest" });
  }
}
async function saveOwnedCopyChange() {
  try { await persist(["collection", "decks"]); }
  catch (error) { console.error(error); showToast("保存できませんでした。空き容量を確認してください。"); }
  renderCollection();
  renderDecks();
  if (!state.editingDeck) return;
  renderDeckEditor();
  if (state.editingDeckEntry && els.deckEntryDialog.open) renderDeckEntryEditor();
}
async function removeOwnedCopyFromDeckEntry(lotId) {
  const taken = takeOneOwnedCopy(state.collection, lotId);
  if (!taken) return;
  if (!taken.left) keepDeckEntriesOfRemovedLot([...state.decks, state.editingDeck], taken.lot);
  removedOwnedCopy = taken;
  const status = $("#deckEntryRemoveStatus");
  showInlineStatus(status, `${nameOf(taken.lot)}（${ownedLotLabel(taken.lot)}）を所持カードから1枚削除しました。残り${taken.left}枚`, { sticky: true });
  const undo = document.createElement("button");
  undo.type = "button";
  undo.className = "ghost deck-entry-undo-remove";
  undo.textContent = "元に戻す";
  undo.addEventListener("click", undoOwnedCopyRemoval);
  status.querySelector(".inline-status-close").before(undo);
  await saveOwnedCopyChange();
  status.scrollIntoView({ block: "nearest" });
}
async function undoOwnedCopyRemoval() {
  if (!removedOwnedCopy) return;
  putBackOwnedCopy(state.collection, removedOwnedCopy);
  removedOwnedCopy = null;
  showInlineStatus($("#deckEntryRemoveStatus"), "所持カードを元に戻しました");
  await saveOwnedCopyChange();
}

function setDeckEntrySectionQuantity(section, quantity) {
  const template = currentDeckCardTemplate();
  if (!template) return;
  if (!isCommanderDeck() && section === "commander") return;
  const value = Math.max(0, Number(quantity || 0));
  const entry = deckEntryForCurrentCardSection(section);
  if (value <= 0) {
    if (entry) state.editingDeck.entries = state.editingDeck.entries.filter(item => item !== entry);
  } else if (entry) {
    entry.quantity = value;
  } else {
    // A version opened from another one goes right after it, or last when that one is not in this section.
    const entries = state.editingDeck.entries, beside = entries.findIndex(item => item.cardId === state.editingDeckEntry.beside && item.section === section);
    entries.splice(beside < 0 ? entries.length : beside + 1, 0, { cardId: template.cardId, card: template.card, section, quantity: value });
  }
  const remaining = state.editingDeck.entries.filter(item => item.cardId === template.cardId);
  const active = remaining.find(item => item.section === section) || remaining[0] || null;
  state.editingDeckEntry = active ? { cardId: template.cardId, section: active.section } : { cardId: template.cardId, section, draftCard: template.card };
  scheduleDeckTextSave();
  renderDeckEntryEditor();
}

function adjustDeckEntrySectionQuantity(section, delta) {
  const current = deckEntryForCurrentCardSection(section)?.quantity || 0;
  setDeckEntrySectionQuantity(section, current + delta);
}

function setDeckEntryQuantity(quantity) {
  const entry = currentDeckEntry();
  if (!entry) return;
  entry.quantity = Math.max(1, Number(quantity || 1));
  scheduleDeckTextSave();
  renderDeckEntryEditor();
}

function moveDeckEntrySection(section) {
  const entry = currentDeckEntry();
  if (!entry || entry.section === section) return;
  const existing = state.editingDeck.entries.find(item => item !== entry && item.cardId === entry.cardId && item.section === section);
  if (existing) {
    existing.quantity += entry.quantity;
    state.editingDeck.entries = state.editingDeck.entries.filter(item => item !== entry);
    state.editingDeckEntry = { cardId: existing.cardId, section: existing.section };
  } else {
    entry.section = section;
    state.editingDeckEntry.section = section;
  }
  autoSaveEditingDeck();
  renderDeckEditor(); renderDeckEntryEditor();
}

function removeCurrentDeckEntry() {
  const entry = currentDeckEntry();
  if (!entry) return;
  state.editingDeck.entries = state.editingDeck.entries.filter(item => item !== entry);
  state.editingDeckEntry = null;
  els.deckEntryDialog.close();
  autoSaveEditingDeck();
  renderDeckEditor();
  showToast("デッキから削除しました");
}

function deckEntrySortValue(entry, mode) {
  const card = cardForDeckEntry(entry) || {};
  if (mode === "name") return nameOf(card).toLowerCase();
  if (mode === "mana") return Number(card.manaValue ?? card.cmc ?? 0);
  if (mode === "color") {
    const type = String(card.typeLine || card.type_line || "");
    if (type.includes("Land")) return "0";
    const identity = card.colorIdentity || card.color_identity || card.colors || [];
    const order = { W: "1", U: "2", B: "3", R: "4", G: "5" };
    return identity.length ? identity.map(color => order[color] || "9").sort().join("") : "0";
  }
  if (mode === "type") return deckTypeIndex(card);
  return "";
}

// The sort's conditions, the most important first. Later ones order the cards the earlier ones leave equal.
const DECK_SORT_LABELS = { type: "カードタイプ", mana: "マナ総量", color: "色", name: "名前" };
function deckSortKeysOf(value) {
  const keys = [...new Set(Array.isArray(value) ? value : [])].filter(key => Object.hasOwn(DECK_SORT_LABELS, key));
  return keys.length ? keys : Object.keys(DECK_SORT_LABELS);
}
function isDeckLandEntry(entry) { return deckTypeIndex(cardForDeckEntry(entry)) === DECK_TYPES.length - 1; }
// Basic lands lead the lands, in the order 平地・島・沼・山・森; every other land comes after them.
function deckBasicLandRank(entry) {
  const card = cardForDeckEntry(entry), type = String(card?.typeLine || card?.type_line || "").split("//")[0];
  if (!/\bBasic\b/.test(type)) return 9;
  const index = ["Plains", "Island", "Swamp", "Mountain", "Forest"].findIndex(name => type.includes(name));
  return index < 0 ? 5 : index;
}
function sortedDeckSection(entries, keys, keepLands) {
  if (keepLands) return [...entries.filter(entry => !isDeckLandEntry(entry)).sort(compareDeckEntries(keys)), ...entries.filter(isDeckLandEntry)];
  const sorted = [...entries].sort(compareDeckEntries(keys));
  if (state.deckCardLayout !== "list") return sorted;
  // The リスト view always has a group of lands, whatever the conditions are.
  const lands = sorted.filter(isDeckLandEntry).sort((a, b) => deckBasicLandRank(a) - deckBasicLandRank(b));
  return sorted.map(entry => isDeckLandEntry(entry) ? lands.shift() : entry);
}
function compareDeckEntries(keys) {
  return (a, b) => {
    for (const key of keys) {
      const av = deckEntrySortValue(a, key);
      const bv = deckEntrySortValue(b, key);
      const difference = typeof av === "number" || typeof bv === "number" ? Number(av) - Number(bv) : String(av).localeCompare(String(bv), "ja");
      if (difference) return difference;
      if (key === "type" && isDeckLandEntry(a)) {
        const basics = deckBasicLandRank(a) - deckBasicLandRank(b);
        if (basics) return basics;
      }
    }
    return nameOf(cardForDeckEntry(a) || {}).localeCompare(nameOf(cardForDeckEntry(b) || {}), "ja");
  };
}

function sortDeckEntries(keys, keepLands = false) {
  const sections = deckDisplaySections();
  const sorted = [];
  sections.forEach(section => sorted.push(...sortedDeckSection(state.editingDeck.entries.filter(entry => entry.section === section), keys, keepLands)));
  state.editingDeck.entries.filter(entry => !sections.includes(entry.section)).forEach(entry => sorted.push(entry));
  state.editingDeck.entries = sorted;
  autoSaveEditingDeck();
  renderDeckEditor();
  showToast(`${keys.map(key => DECK_SORT_LABELS[key]).join("→")}の順に並び替えました${keepLands ? "（土地はそのまま）" : ""}`);
}
// 並び替え dialog: one condition per place. It opens with the last ones used.
function deckSortSelects() { return [...document.querySelectorAll("#deckSortDialog select")]; }
function fillDeckSortSelects(keys) {
  deckSortSelects().forEach((select, index) => {
    select.innerHTML = `${index ? '<option value="">指定なし</option>' : ""}${Object.entries(DECK_SORT_LABELS).map(([key, label]) => `<option value="${key}">${label}</option>`).join("")}`;
    select.value = select.dataset.key = keys[index] || "";
  });
}
// Picking a condition another place already has swaps the two.
function changeDeckSortKey(select) {
  const other = deckSortSelects().find(item => item !== select && item.value && item.value === select.value);
  const keys = deckSortSelects().map(item => item === other ? select.dataset.key : item.value);
  fillDeckSortSelects(deckSortKeysOf(keys));
}
async function applyDeckSort() {
  const keys = deckSortKeysOf(deckSortSelects().map(select => select.value)), keepLands = $("#deckSortKeepLands").checked;
  $("#deckSortDialog").close();
  state.deckSortKeys = keys; state.deckSortKeepLands = keepLands;
  sortDeckEntries(keys, keepLands);
  try { await appStorage.setItem(KEYS.deckSortKeys, JSON.stringify(keys)); await appStorage.setItem(KEYS.deckSortKeepLands, keepLands ? "1" : "0"); }
  catch { showToast("並び替えましたが、この条件を次回用に保存できませんでした"); }
}

function moveCurrentDeckEntry(direction) {
  const entry = currentDeckEntry();
  if (!entry) return;
  // Among cards of one name the front one stays first; past the others, the whole group moves.
  const blocks = deckSectionBlocks(entry.section), blockIndex = blocks.findIndex(list => list.includes(entry)), block = blocks[blockIndex];
  const from = block.indexOf(entry), to = from + direction, neighbor = deckBlockNeighbor(blocks, blockIndex, direction);
  if (from >= 1 && to >= 1 && to < block.length) [block[from], block[to]] = [block[to], block[from]];
  else if (neighbor >= 0) [blocks[blockIndex], blocks[neighbor]] = [blocks[neighbor], blocks[blockIndex]];
  else return;
  setDeckSectionOrder(entry.section, blocks.flat());
  autoSaveEditingDeck();
  renderDeckEditor(); renderDeckEntryEditor();
}

function addDeckEntry(cardId, card, targetSection = els.deckSection.value) {
  const section = !isCommanderDeck() && targetSection === "commander" ? "main" : targetSection;
  const entry = state.editingDeck.entries.find(item => item.cardId === cardId && item.section === section);
  if (entry) entry.quantity += 1; else state.editingDeck.entries.push({ cardId, card, section, quantity: 1 });
  autoSaveEditingDeck();
  renderDeckEditor();
}

function addOwnedToDeck(cardId, section = els.deckSection.value) {
  const card = state.collection.find(item => item.id === cardId);
  if (card) {
    addDeckEntry(cardId, deckCardSnapshot(card), section);
    showInlineStatus(els.deckOwnedAddStatus, `${nameOf(card)}を${sectionLabel(section)}に追加しました`);
    showToast("デッキに追加しました");
  }
}

function openDeckSearchCard(index) {
  const card = state.deckSearchResults[index];
  if (card) openCardDialog(card, "deck");
}

function addSelectedCardToDeck() {
  const card = state.selectedCard;
  if (!card || !state.editingDeck) return;
  const section = els.deckSection.value;
  addDeckEntry(`scryfall-${cardScryfallId(card)}`, deckCardSnapshot(card), section);
  showInlineStatus(els.cardActionStatus, `${nameOf(card)}を${sectionLabel(section)}に追加しました`);
  showToast("選択したイラストをデッキに追加しました");
}

function stepSelectedCardQuantity(delta) {
  if (!els.cardQuantity) return;
  const current = Number(els.cardQuantity.value || 0);
  els.cardQuantity.value = Math.max(0, current + delta);
}

async function searchDeckCards() {
  const query = els.deckGlobalSearch.value.trim();
  const subtype = $("#deckSearchSubtype")?.value.trim() || "";
  const filters = buildCardSearchFilters({prefix:"deckSearch", omitSubtype:localizedSubtypeNeedsClientFilter(subtype)});
  const exactMatch = Boolean(query) && els.deckSearchMatch.value === "exact";
  if ((!query && !stripLanguageFilter(filters) && !subtype) || !navigator.onLine) {
    els.deckGlobalSearchStatus.textContent = navigator.onLine ? "カード名または検索条件を指定してください" : "オフラインのため検索できません";
    return;
  }
  els.deckGlobalSearchButton.disabled = true;
  els.deckGlobalSearchStatus.textContent = "検索中…";
  deckSearchRenderLimit = 50;
  state.deckSearchResults = [];
  renderDeckEditor();
  try {
    let cards = (await fetchSearchCandidates(query, filters, effectiveSearchLanguage("deckSearch") || (isJapanese(query) ? "ja" : "en"), exactMatch, exactMatch ? 40 : Number.POSITIVE_INFINITY, {localizedSubtype:subtype, exhaustive:Boolean(stripLanguageFilter(filters) || subtype)})).cards;
    const needle = normalizeCardName(query);
    const aliasNeedles = aliasTargetsForQuery(query, { exactOnly: exactMatch }).map(normalizeCardName);
    cards.sort((a, b) => {
      const aExact = cardSearchNames(a).some(name => {
        const normalized = normalizeCardName(name);
        return normalized === needle || aliasNeedles.includes(normalized);
      }) ? 1 : 0;
      const bExact = cardSearchNames(b).some(name => {
        const normalized = normalizeCardName(name);
        return normalized === needle || aliasNeedles.includes(normalized);
      }) ? 1 : 0;
      return bExact - aExact;
    });
    const displayLanguage = $("#deckSearchLanguage")?.value || state.defaultCardLanguage;
    cards = applyJpIndexToCards(cards.map(card => ({ ...card, _preferJpDisplay: displayLanguage === "ja" })));
    const groups = new Map();
    cards.forEach(card => { const key = card.oracle_id || card.name; if (!groups.has(key)) groups.set(key, card); });
    state.deckSearchResults = [...groups.values()];
    els.deckGlobalSearchStatus.textContent = state.deckSearchResults.length ? `${state.deckSearchResults.length}種類を表示` : "カードが見つかりませんでした";
    renderDeckEditor();
  } catch {
    els.deckGlobalSearchStatus.textContent = "検索に失敗しました。通信状態を確認してください";
  } finally {
    els.deckGlobalSearchButton.disabled = false;
  }
}

function changeDeckEntry(cardId, section, delta) {
  const entry = state.editingDeck.entries.find(item => item.cardId === cardId && item.section === section);
  entry.quantity += delta;
  if (entry.quantity <= 0) state.editingDeck.entries = state.editingDeck.entries.filter(item => item !== entry);
  autoSaveEditingDeck();
  renderDeckEditor();
}

function missingCount(deck) {
  const seen = new Set();
  return deck.entries.reduce((sum, entry) => {
    const card = cardForDeckEntry(entry);
    const key = card?.scryfallId || entry.cardId;
    if (seen.has(key)) return sum;
    seen.add(key);
    return sum + missingQuantityForEntry(entry, deck);
  }, 0);
}

async function saveDeck() {
  cancelDeckTextSave();
  deckTextListDirty = false;
  const deck = state.editingDeck;
  deck.name = els.deckName.value.trim() || "名称未設定のデッキ";
  deck.format = els.deckFormat.value;
  deck.memo = els.deckMemo.value.trim();
  normalizeDeckSectionsForFormat();
  deck.updatedAt = Date.now();
  storeDeckVersion(deck);
  const index = state.decks.findIndex(item => item.id === deck.id);
  if (index >= 0) state.decks[index] = deck; else state.decks.unshift(deck);
  // On a conflict the editor stays open with this deck; saving again puts it into the reloaded list.
  if (!(await persist())) return;
  els.deckDialog.close(); renderDecks(); showToast("デッキを保存しました");
}

async function duplicateDeck() {
  if (!state.editingDeck) return;
  const sourceName = els.deckName.value.trim() || state.editingDeck.name || "\u540d\u79f0\u672a\u8a2d\u5b9a\u306e\u30c7\u30c3\u30ad";
  if (!confirm(`\u300c${sourceName}\u300d\u3092\u30b3\u30d4\u30fc\u3057\u307e\u3059\u304b\uff1f`)) return;
  const now = Date.now();
  state.editingDeck.name = els.deckName.value.trim() || state.editingDeck.name || "名称未設定のデッキ";
  state.editingDeck.format = els.deckFormat.value;
  state.editingDeck.name = sourceName;
  state.editingDeck.memo = els.deckMemo.value.trim();
  normalizeDeckSectionsForFormat();
  const source = structuredClone(state.editingDeck);
  const copy = structuredClone(source);
  delete copy.mergeUndo;
  delete copy.versions;
  delete copy.activeVersion;
  copy.id = uid();
  copy.name = `${source.name} コピー`;
  copy.inUse = false;
  copy.broken = false;
  delete copy.lent;
  copy.createdAt = now;
  copy.updatedAt = now;
  state.decks.unshift(copy);
  state.editingDeck = structuredClone(copy);
  if (!(await persist())) { state.editingDeck = source; return; }
  els.deleteDeckButton.hidden = false;
  fillDeckDialog();
  renderDecks();
  showToast("デッキをコピーしました");
}

async function deleteDeck() {
  if (!confirm(`「${state.editingDeck.name}」を全バージョンごと削除しますか？`)) return;
  cancelDeckTextSave();
  deckTextListDirty = false;
  state.decks = state.decks.filter(deck => deck.id !== state.editingDeck.id);
  if (!(await persist())) return;
  els.deckDialog.close(); renderDecks(); showToast("デッキを削除しました");
}

function buildPurchaseTransfer(purchases, collection, purchaseId, quantity) {
  const card = purchases.find(item => item.id === purchaseId);
  if (!card || !Number.isInteger(quantity) || quantity < 1 || quantity > card.quantity) throw new Error('購入済み枚数は購入予定の範囲内で入力してください');
  const condition = normalizeCardCondition(card.condition);
  const target = collection.find(item =>
    (card.scryfallId ? item.scryfallId === card.scryfallId : item.set === card.set && item.collectorNumber === card.collectorNumber && item.name === card.name) &&
    item.language === card.language && item.finish === card.finish &&
    normalizeCardCondition(item.condition) === condition && (item.location || '') === (card.location || '')
  );
  const nextCollection = target
    ? collection.map(item => item.id === target.id ? {...item, quantity:Number(item.quantity || 0) + quantity} : item)
    : [{...card, id:uid(), quantity, condition, location:card.location || '', favorite:false, favoriteGroupIds:[], addedAt:Date.now()}, ...collection];
  const nextPurchases = purchases.flatMap(item => item.id !== purchaseId ? [item] : item.quantity === quantity ? [] : [{...item, quantity:item.quantity-quantity}]);
  return {collection:nextCollection, purchases:nextPurchases};
}

async function savePurchaseTransfer(next) {
  if (unreadableKeys.has(KEYS.collection) || unreadableKeys.has(KEYS.purchases)) throw new Error("保存データを読み込めなかったため、保存を止めています");
  await appStorage.writeBatch([[KEYS.collection, JSON.stringify(next.collection)], [KEYS.purchases, JSON.stringify(next.purchases)]]);
  state.collection = next.collection;
  state.purchases = next.purchases;
}

function openPurchaseTransfer(card) {
  const dialog = $('#purchaseTransferDialog');
  dialog.dataset.purchaseId = card.id;
  $('#purchaseTransferName').textContent = nameOf(card);
  $('#purchaseTransferQuantity').value = card.quantity;
  $('#purchaseTransferQuantity').max = card.quantity;
  $('#purchaseTransferStatus').textContent = `購入予定：${card.quantity}枚。追加した分だけ購入予定から減らします。`;
  dialog.showModal();
}

$('#purchaseTransferCancel').addEventListener('click', () => $('#purchaseTransferDialog').close());
$('#purchaseTransferForm').addEventListener('submit', async event => {
  event.preventDefault();
  const dialog = $('#purchaseTransferDialog');
  if (!dialog.open) return;
  const quantity = Number($('#purchaseTransferQuantity').value);
  try {
    const next = buildPurchaseTransfer(state.purchases, state.collection, dialog.dataset.purchaseId, quantity);
    await savePurchaseTransfer(next);
  } catch (error) {
    $('#purchaseTransferStatus').textContent = error.message.includes('購入済み枚数') || error.name === 'StorageConflictError' ? error.message : '保存できませんでした。端末の空き容量を確認して再試行してください。';
    return;
  }
  dialog.close();
  renderPurchases(); renderCollection(); renderDecks(); renderBackupSummary();
  showToast(`購入済みの${quantity}枚をコレクションに追加しました`);
});

function purchaseIdentity(card) {
  return JSON.stringify([card.scryfallId || [card.set, card.collectorNumber, card.name], card.language, card.finish, card.condition]);
}

function validatePurchases(items) {
  if (!Array.isArray(items)) throw new Error("購入予定の形式が不正です");
  const ids = new Set();
  for (const item of items) {
    if (!item || typeof item.id !== "string" || ids.has(item.id) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 9999) throw new Error("購入予定の形式が不正です");
    ids.add(item.id);
  }
  return items;
}

async function savePurchases(items) {
  // Save first so a quota error never leaves the UI pretending a change was saved.
  try {
    await appStorage.writeBatch([[KEYS.purchases, JSON.stringify(validatePurchases(items))]]);
    state.purchases = items;
    renderPurchases();
    return true;
  } catch (error) {
    if (error?.name !== "StorageConflictError") showToast("購入予定を保存できませんでした。枚数と端末の空き容量を確認してください");
    return false;
  }
}

// Built when tapped from the printing, language and condition chosen at that moment, as a planned purchase would be.
document.querySelector("#cardWisdomGuildLink")?.addEventListener("click", event => {
  if (state.selectedCard) event.currentTarget.href = purchaseWisdomGuildUrl(compactCard(state.selectedCard));
});

async function addSelectedPurchase() {
  if (!state.selectedCard) return;
  const quantity = Number($("#purchaseQuantity").value);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 9999) {
    showInlineStatus(els.cardActionStatus, "購入予定枚数は1〜9999の整数で入力してください", { sticky: true });
    return;
  }
  const incoming = compactCard(state.selectedCard);
  incoming.quantity = quantity;
  const existing = state.purchases.find(item => purchaseIdentity(item) === purchaseIdentity(incoming));
  if (existing && existing.quantity + quantity > 9999) {
    showInlineStatus(els.cardActionStatus, "購入予定枚数の合計は9999枚までです", { sticky: true });
    return;
  }
  const items = existing ? state.purchases.map(item => item.id === existing.id ? { ...item, quantity: item.quantity + quantity } : item) : [...state.purchases, incoming];
  if (await savePurchases(items)) showInlineStatus(els.cardActionStatus, `購入予定に${quantity}枚追加しました（合計${existing ? existing.quantity + quantity : quantity}枚）`, { sticky: true });
}

// Purchase tab search: card names only, one result per card; a result opens the purchase-only dialog.
let purchaseSearchRequestId = 0;
let purchaseSearchRenderLimit = 50;
let purchaseSearchCards = [];

function purchaseSearchGroups(cards, displayLanguage) {
  const groups = new Map();
  for (const card of cards || []) {
    const key = card.oracle_id || card.name;
    if (!key) continue;
    const current = groups.get(key);
    if (!current || (card.lang === displayLanguage && current.lang !== displayLanguage)) groups.set(key, card);
  }
  return [...groups.values()];
}

function renderPurchaseSearchResults() {
  const visible = purchaseSearchCards.slice(0, purchaseSearchRenderLimit);
  $("#purchaseSearchResults").innerHTML = visible.map((card, index) => `
    <button type="button" class="search-result" data-index="${index}">
      <img ${localizedImageAttrs(card)} src="${esc(imageOf(card))}" alt="" loading="lazy" decoding="async">
      <span><strong>${esc(nameOf(card))}</strong><small>${printedNameOf(card) ? `カード上の名前：${esc(printedNameOf(card))} · ` : ""}${altNameOf(card) ? `${esc(altNameOf(card))} · ` : ""}タップして版を選び、購入予定に追加</small></span>
    </button>`).join("");
  $("#closePurchaseSearchResults").hidden = !purchaseSearchCards.length;
  const more = $("#morePurchaseSearchResults");
  more.hidden = visible.length >= purchaseSearchCards.length;
  more.textContent = `さらに50件表示（${visible.length} / ${purchaseSearchCards.length}件）`;
}

async function searchPurchaseCards() {
  const query = $("#purchaseSearchInput").value.trim();
  const status = $("#purchaseSearchStatus");
  if (!query) { status.textContent = "カード名を入力してください"; return; }
  if (!navigator.onLine) { status.textContent = "オフラインのため検索できません"; return; }
  const requestId = ++purchaseSearchRequestId;
  const displayLanguage = state.defaultCardLanguage;
  const show = cards => {
    purchaseSearchCards = purchaseSearchGroups(applyJpIndexToCards(cards.map(card => ({ ...card, _preferJpDisplay: displayLanguage === "ja" || isJapanese(query) }))), displayLanguage);
    renderPurchaseSearchResults();
  };
  purchaseSearchRenderLimit = 50;
  purchaseSearchCards = [];
  renderPurchaseSearchResults();
  $("#purchaseSearchButton").disabled = true;
  status.textContent = "検索中…";
  try {
    const result = await fetchSearchCandidates(query, "", isJapanese(query) ? "ja" : displayLanguage, false, Number.POSITIVE_INFINITY, {
      onProgress: cards => {
        if (requestId !== purchaseSearchRequestId) return;
        show(cards);
        status.textContent = `${purchaseSearchCards.length}種類を表示・続きを検索中…`;
      },
    });
    if (requestId !== purchaseSearchRequestId) return;
    show(result.cards);
    status.textContent = purchaseSearchCards.length ? `${purchaseSearchCards.length}種類を表示` : (result.error?.details || "カードが見つかりませんでした");
  } catch {
    if (requestId === purchaseSearchRequestId) status.textContent = "検索に失敗しました。通信状態を確認してください";
  } finally {
    if (requestId === purchaseSearchRequestId) $("#purchaseSearchButton").disabled = false;
  }
}

let purchasePress = null;
let purchaseSelection = null;
let suppressPurchaseClick = false;

// Owned copies of a planned purchase: the same printing (any language or finish) and every printing of the card.
function purchaseOwnedCounts(card, collection) {
  const set = String(card.set || "").toUpperCase(), number = String(card.collectorNumber || "");
  const samePrint = collection.reduce((sum, item) => {
    const quantity = Number(item.quantity || 0);
    return sum + (set && number && String(item.set || "").toUpperCase() === set && String(item.collectorNumber || "") === number && isSameOwnedCardName(card, item) && Number.isFinite(quantity) ? Math.max(0, quantity) : 0);
  }, 0);
  return { samePrint, sameName: sameCardNameOwnedTotal(card, collection) };
}

function purchaseOwnedLabel(card) {
  const { samePrint, sameName } = purchaseOwnedCounts(card, state.collection);
  if (!sameName) return "未所持";
  return samePrint === sameName ? `所持 ${samePrint}枚` : `所持 ${samePrint}枚（同名${sameName}）`;
}

// Reference price of a planned purchase, from the same price order as the collection (mostly Scryfall's).
function purchasePriceLine(card) {
  const unit = unitYenValueOf(card);
  return unit == null ? "価格なし" : `参考 ${formatYen(unit)}`;
}
function purchasePriceSummary(items) {
  let total = 0, unpriced = 0;
  for (const card of items) { const value = yenValueOf(card); if (value == null) unpriced++; else total += value; }
  return items.length ? `参考合計 ${formatYen(total)}${unpriced ? `（価格なし${unpriced}種を除く）` : ""}` : "";
}

// Scryfall prices of planned purchases, refreshed once a day while prices are shown. Set and number find the
// English printing, whose price also stands in for a Japanese card (as in the collection).
let purchasePriceRun = null;
function refreshPurchasePrices() {
  if (!purchasePriceRun) purchasePriceRun = runPurchasePriceRefresh().catch(() => {}).finally(() => { purchasePriceRun = null; });
  return purchasePriceRun;
}
async function runPurchasePriceRefresh() {
  if (state.purchasePriceDisplay !== "shown" || !navigator.onLine || !state.useScryfallPrices) return;
  const key = card => `${String(card.set).toLowerCase()}:${String(card.collectorNumber).toLowerCase()}`;
  const stale = state.purchases.filter(card => card.set && card.collectorNumber && Date.now() - Number(card.purchasePriceCheckedAt || 0) > DAY_MS);
  const printings = [...new Map(stale.map(card => [key(card), card])).values()];
  if (!printings.length) return;
  const found = new Map();
  for (let index = 0; index < printings.length; index += 75) {
    if (index) await new Promise(resolve => setTimeout(resolve, 100));
    const response = await fetchScryfallCollection(printings.slice(index, index + 75).map(card => ({ set: String(card.set).toLowerCase(), collector_number: String(card.collectorNumber) })));
    if (!response.ok) return;
    for (const card of (await response.json()).data || []) found.set(`${card.set}:${String(card.collector_number).toLowerCase()}`, card);
  }
  const checked = new Set(printings.map(key)), now = Date.now();
  const items = state.purchases.map(item => {
    if (!checked.has(key(item))) return item;
    const next = { ...item, purchasePriceCheckedAt: now }, english = found.get(key(item));
    if (!english) return next;
    for (const [field, source, fromEnglish, price] of [["priceUsd", "priceUsdSource", "priceUsdFromEnglish", "usd"], ["priceUsdFoil", "priceUsdFoilSource", "priceUsdFoilFromEnglish", "usd_foil"], ["priceUsdEtched", "priceUsdEtchedSource", "priceUsdEtchedFromEnglish", "usd_etched"]]) {
      const value = english.prices?.[price] || null;
      next[field] = value; next[source] = value ? "scryfall" : ""; next[fromEnglish] = Boolean(value) && english.lang !== item.language;
    }
    next.priceUpdatedAt = now;
    return next;
  });
  await savePurchases(items);
}

// Owned copies of the card in another artwork than the planned one, one group per artwork.
function purchaseOtherArtworks(card, collection) {
  const art = cardIllustrationKey(card), groups = new Map();
  for (const lot of collection) {
    if (!(Number(lot.quantity) > 0) || !isSameOwnedCardName(card, lot)) continue;
    const lotArt = cardIllustrationKey(lot);
    const samePrint = String(lot.set || "").toUpperCase() === String(card.set || "").toUpperCase() && String(lot.collectorNumber || "") === String(card.collectorNumber || "");
    if (art && lotArt ? art === lotArt : samePrint) continue;
    const groupKey = lotArt || `${String(lot.set || "").toUpperCase()}#${lot.collectorNumber || ""}`;
    if (!groups.has(groupKey)) groups.set(groupKey, []);
    groups.get(groupKey).push(lot);
  }
  return [...groups.values()];
}
let purchaseArtworkLots = [];
function openPurchaseArtworks(card) {
  const groups = purchaseOtherArtworks(card, state.collection);
  purchaseArtworkLots = groups.flat();
  $("#purchaseArtworksTitle").textContent = `${nameOf(card)} の所持している別イラスト（${groups.length}種）`;
  $("#purchaseArtworksList").innerHTML = purchaseArtworkLots.map((lot, index) => `
    <button type="button" class="purchase-artwork" data-index="${index}">
      <img ${localizedImageAttrs(lot)} src="${esc(lot.image || "")}" alt="" loading="lazy" decoding="async">
      <span>${esc(lot.set || "")} #${esc(lot.collectorNumber || "")}<br>${cardLanguageLabel(lot.language)}${lot.finish === "foil" ? "・Foil" : lot.finish === "etched" ? "・Etched" : ""}・${Number(lot.quantity || 0)}枚</span>
    </button>`).join("");
  $("#purchaseArtworksDialog").showModal();
}

// Opens the card's Wisdom Guild price page, narrowed to this set and language like the price lookup.
function purchaseWisdomGuildUrl(card) {
  return wisdomGuildPriceUrl(card, wisdomGuildPriceNames(card)[0] || card.name || "");
}

function renderPurchases() {
  endPurchasePress();
  if (!state.purchases.some(card => card.id === purchaseSelection)) purchaseSelection = null;
  $("#cancelPurchaseReorder").hidden = !purchaseSelection;
  const total = state.purchases.reduce((sum, card) => sum + card.quantity, 0);
  const priceSummary = state.purchasePriceDisplay === "shown" ? purchasePriceSummary(state.purchases) : "";
  $("#purchaseSummary").textContent = `${state.purchases.length}種類・${total.toLocaleString("ja-JP")}枚${priceSummary ? `\n${priceSummary}` : ""}`;
  const images = state.purchaseViewMode === "images";
  document.querySelectorAll("[data-purchase-view]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.purchaseView === state.purchaseViewMode)));
  $("#purchaseList").classList.toggle("purchase-grid", images);
  $("#purchaseReorderHelp").textContent = images ? "画像をタップ → 操作。長押し → 別の画像を選ぶと順番を入れ替えます。" : "画像を長押し → 別の画像を選ぶと順番を入れ替えます。";
  $("#purchaseList").innerHTML = !state.purchases.length ? '<div class="empty">購入予定のカードはまだありません。</div>' : images
    ? state.purchases.map(card => `
    <article class="purchase-tile" data-purchase-id="${esc(card.id)}">
      <button type="button" class="purchase-image${purchaseSelection === card.id ? " purchase-selected" : ""}" aria-label="${esc(nameOf(card))} 購入予定${card.quantity}枚：タップで操作、長押しで並び替え" aria-pressed="${purchaseSelection === card.id}"><img ${localizedImageAttrs(card)} src="${esc(card.image || "")}" alt="" loading="lazy" decoding="async" draggable="false"><span class="purchase-quantity" aria-hidden="true">${card.quantity}</span></button>
    </article>`).join("")
    : state.purchases.map(card => purchaseDetailHtml(card)).join("");
  renderPurchaseSheet();
}

function purchaseDetailHtml(card, inSheet = false) {
    const owned = purchaseOwnedCounts(card, state.collection).sameName > 0, artworks = purchaseOtherArtworks(card, state.collection).length;
    const finish = card.finish === "foil" ? " · Foil" : card.finish === "etched" ? " · Etched" : "";
    return `
    <article class="purchase-item card" data-purchase-id="${esc(card.id)}">
      ${inSheet ? `<div class="purchase-image"><img ${localizedImageAttrs(card)} src="${esc(card.image || "")}" alt="" decoding="async"></div>` : `<button type="button" class="purchase-image${purchaseSelection === card.id ? " purchase-selected" : ""}" aria-label="${esc(nameOf(card))}：長押しで並び替え" aria-pressed="${purchaseSelection === card.id}"><img ${localizedImageAttrs(card)} src="${esc(card.image || "")}" alt="${esc(nameOf(card))}" loading="lazy" decoding="async" draggable="false"></button>`}
      <div class="purchase-info">
        <div class="purchase-title"><h2>${esc(nameOf(card))}</h2>
          <details class="purchase-menu"><summary aria-label="${esc(nameOf(card))}のその他の操作">…</summary><div class="purchase-menu-panel">
            <a href="${esc(purchaseWisdomGuildUrl(card))}" target="_blank" rel="noopener noreferrer">Wisdom Guildで相場を見る</a>
            ${artworks ? `<button type="button" data-purchase-action="artworks">所持している別イラスト（${artworks}種）</button>` : ""}
            <button type="button" class="purchase-menu-delete" data-purchase-action="delete">削除</button>
          </div></details></div>
        <p class="muted">${esc(card.set)} #${esc(card.collectorNumber)} · ${cardLanguageLabel(card.language)} · ${esc(card.condition)}${finish}</p>
        <p class="purchase-chips"><span class="purchase-owned${owned ? "" : " none"}">${esc(purchaseOwnedLabel(card))}</span>${state.purchasePriceDisplay === "shown" ? `<span class="purchase-price" title="${esc(cardPriceLabel(card))}">${esc(purchasePriceLine(card))}</span>` : ""}</p>
      </div>
      <div class="purchase-controls">
        <span class="purchase-stepper"><button type="button" data-purchase-action="minus" aria-label="購入予定枚数を1枚減らす" ${card.quantity <= 1 ? "disabled" : ""}>−</button><b aria-label="購入予定 ${card.quantity}枚">${card.quantity}</b><button type="button" data-purchase-action="plus" aria-label="購入予定枚数を1枚増やす" ${card.quantity >= 9999 ? "disabled" : ""}>＋</button></span>
        <button type="button" class="purchase-receive" data-purchase-action="receive" aria-label="購入済み・所持に追加">購入済み</button>
      </div>
    </article>`;
}

// Image view: the tapped card's actions in a sheet. It follows every re-render and closes when the card is gone.
let purchaseSheetId = null;
function openPurchaseSheet(id) {
  purchaseSheetId = id;
  renderPurchaseSheet();
  if (purchaseSheetId && !$("#purchaseSheet").open) $("#purchaseSheet").showModal();
}
function closePurchaseSheet() {
  purchaseSheetId = null;
  if ($("#purchaseSheet").open) $("#purchaseSheet").close();
}
function renderPurchaseSheet() {
  if (!purchaseSheetId) return;
  const card = state.purchases.find(item => item.id === purchaseSheetId);
  if (!card || state.purchaseViewMode !== "images") { closePurchaseSheet(); return; }
  $("#purchaseSheetBody").innerHTML = purchaseDetailHtml(card, true);
}

$("#addPurchaseButton").addEventListener("click", addSelectedPurchase);
$("#purchaseSearchButton").addEventListener("click", searchPurchaseCards);
$("#purchaseSearchInput").addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); searchPurchaseCards(); } });
$("#purchaseSearchResults").addEventListener("click", event => {
  const card = purchaseSearchCards[Number(event.target.closest(".search-result")?.dataset.index)];
  if (card) openCardDialog(card, "purchase");
});
// Closing the results brings the purchase list back up; the search word stays for another try.
$("#closePurchaseSearchResults").addEventListener("click", () => {
  ++purchaseSearchRequestId;
  purchaseSearchCards = [];
  renderPurchaseSearchResults();
  $("#purchaseSearchButton").disabled = false;
  $("#purchaseSearchStatus").textContent = "カードを選ぶと、版・言語・状態・枚数を決めて追加できます";
});
$("#morePurchaseSearchResults").addEventListener("click", () => {
  purchaseSearchRenderLimit += 50;
  renderPurchaseSearchResults();
});
async function handlePurchaseAction(event) {
  const button = event.target.closest("[data-purchase-action]");
  if (!button) return;
  const card = state.purchases.find(item => item.id === button.closest("[data-purchase-id]").dataset.purchaseId);
  if (!card) return;
  const action = button.dataset.purchaseAction;
  button.closest(".purchase-menu")?.removeAttribute("open");
  if (action === "receive") { closePurchaseSheet(); openPurchaseTransfer(card); return; }
  if (action === "artworks") { closePurchaseSheet(); openPurchaseArtworks(card); return; }
  if (action === "delete") {
    if (confirm(`${nameOf(card)}を購入予定から削除しますか？`)) savePurchases(state.purchases.filter(item => item.id !== card.id));
  } else {
    const quantity = card.quantity + (action === "plus" ? 1 : -1);
    if (quantity >= 1 && quantity <= 9999) savePurchases(state.purchases.map(item => item.id === card.id ? { ...item, quantity } : item));
  }
}
function closeOtherPurchaseMenus(event) {
  if (!event.target.matches?.(".purchase-menu") || !event.target.open) return;
  document.querySelectorAll(".purchase-menu[open]").forEach(menu => { if (menu !== event.target) menu.removeAttribute("open"); });
}
for (const container of [$("#purchaseList"), $("#purchaseSheetBody")]) {
  container.addEventListener("click", handlePurchaseAction);
  container.addEventListener("toggle", closeOtherPurchaseMenus, true);
}
$("#closePurchaseSheet").addEventListener("click", closePurchaseSheet);
// A tap on the dimmed area outside the sheet closes it.
$("#purchaseSheet").addEventListener("click", event => { if (event.target === $("#purchaseSheet")) closePurchaseSheet(); });
$("#purchaseSheet").addEventListener("close", () => { purchaseSheetId = null; });
document.querySelectorAll("[data-purchase-view]").forEach(button => button.addEventListener("click", async () => {
  const mode = button.dataset.purchaseView === "images" ? "images" : "detail";
  if (mode === state.purchaseViewMode) return;
  cancelPurchaseReorder();
  state.purchaseViewMode = mode;
  renderPurchases();
  try { await appStorage.setItem(KEYS.purchaseViewMode, mode); } catch { showToast("表示の切り替えを保存できませんでした"); }
}));
document.addEventListener("click", event => {
  if (!event.target.closest?.(".purchase-menu")) document.querySelectorAll(".purchase-menu[open]").forEach(menu => menu.removeAttribute("open"));
});

function endPurchasePress() {
  if (purchasePress) clearTimeout(purchasePress.timer);
  purchasePress = null;
}
function cancelPurchaseReorder() {
  endPurchasePress(); purchaseSelection = null; suppressPurchaseClick = false;
  $("#cancelPurchaseReorder").hidden = true;
  document.querySelectorAll(".purchase-image").forEach(button => {
    button.classList.remove("purchase-selected"); button.setAttribute("aria-pressed", "false");
  });
}
$("#cancelPurchaseReorder").addEventListener("click", cancelPurchaseReorder);
$("#purchaseList").addEventListener("pointerdown", event => {
  const button = event.target.closest(".purchase-image");
  if (!button || (event.pointerType === "mouse" && event.button !== 0) || purchaseSelection) return;
  endPurchasePress();
  purchasePress = { x: event.clientX, y: event.clientY, pointerId: event.pointerId, timer: setTimeout(() => {
    purchaseSelection = button.closest("[data-purchase-id]").dataset.purchaseId;
    suppressPurchaseClick = true;
    endPurchasePress();
    button.classList.add("purchase-selected"); button.setAttribute("aria-pressed", "true");
    $("#cancelPurchaseReorder").hidden = false;
    showToast("入れ替えるカード画像を選んでください");
  }, 450) };
});
$("#purchaseList").addEventListener("pointermove", event => {
  if (purchasePress && Math.hypot(event.clientX - purchasePress.x, event.clientY - purchasePress.y) > 18) endPurchasePress();
});
["pointerup", "pointercancel"].forEach(type => document.addEventListener(type, endPurchasePress, { passive: true }));
$("#purchaseList").addEventListener("pointerleave", endPurchasePress);
$("#purchaseList").addEventListener("contextmenu", event => { if (event.target.closest(".purchase-image")) event.preventDefault(); });
$("#purchaseList").addEventListener("dragstart", event => { if (event.target.closest(".purchase-image")) event.preventDefault(); });
$("#purchaseList").addEventListener("click", async event => {
  const button = event.target.closest(".purchase-image"); if (!button) return;
  const targetId = button.closest("[data-purchase-id]").dataset.purchaseId;
  if (suppressPurchaseClick) {
    suppressPurchaseClick = false;
    if (targetId === purchaseSelection) return;
  }
  if (!purchaseSelection) {
    if (state.purchaseViewMode === "images") { openPurchaseSheet(targetId); return; }
    if (event.detail === 0) {
      purchaseSelection = targetId; renderPurchases();
      showToast("入れ替えるカード画像を選んでください");
    }
    return;
  }
  const from = state.purchases.findIndex(card => card.id === purchaseSelection);
  const to = state.purchases.findIndex(card => card.id === targetId);
  cancelPurchaseReorder();
  if (from < 0 || to < 0 || from === to) return;
  const items = [...state.purchases];
  [items[from], items[to]] = [items[to], items[from]];
  if (await savePurchases(items)) showToast("購入予定の並び順を変更しました");
});
document.addEventListener("keydown", event => { if (event.key === "Escape") cancelPurchaseReorder(); });
window.addEventListener("blur", endPurchasePress);


// The scanner's provisional list is written by the scanner frame into the same storage.
const SCANNER_DRAFTS_KEY = "mtg-pocket.scannerHybrid.v1";
function scannerDraftsSaved() {
  try { const saved = JSON.parse(appStorage.getItem(SCANNER_DRAFTS_KEY) || "null"); return saved && Array.isArray(saved.events) ? saved : null; }
  catch { return null; }
}

// ===== 今後の予定 =====
// 発売予定はScryfallのセット一覧（起動時に取得して保存しているもの）から自動で作る。大会・ローテーションは
// mtg-schedule.js（公式発表をもとに手作業で更新）、自分の予定はこの端末の保存データ（バックアップに含む）。
const SCHEDULE_TYPE_LABELS = { release: "発売", event: "大会", rotation: "ローテーション", mine: "自分の予定" };
const RELEASE_SET_TYPES = new Set(["expansion", "core", "masters", "draft_innovation", "commander", "funny", "starter"]);
const RELEASE_MAIN_SET_TYPES = ["expansion", "core", "masters", "draft_innovation", "funny", "starter", "commander"];
const SCHEDULE_PAST_DAYS = 30;
const ROTATION_DECK_FORMATS = { standard: "スタンダード" };
const ROTATION_CARDS_MAX_AGE = 7 * DAY_MS;
let scheduleFilter = "";
const rotationLoading = new Set();

function localDateKey(date = new Date()) {
  const pad = number => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function dateFromKey(key) {
  const [year, month, day] = String(key || "").split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}
function shiftDateKey(key, days) {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}
function isDateKey(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || "")) && localDateKey(dateFromKey(value)) === value;
}
function formatScheduleDate(item, today) {
  const week = "日月火水木金土";
  const label = (key, withYear) => { const date = dateFromKey(key); return `${withYear ? `${date.getFullYear()}年` : ""}${date.getMonth() + 1}月${date.getDate()}日（${week[date.getDay()]}）`; };
  const showYear = item.date.slice(0, 4) !== today.slice(0, 4);
  return item.endDate && item.endDate !== item.date ? `${label(item.date, showYear)}～${label(item.endDate, false)}` : label(item.date, showYear);
}
function scheduleCountdown(item, today) {
  const end = item.endDate || item.date;
  if (end < today) return "終了";
  if (item.date <= today) return item.date === end ? "今日" : "開催中";
  const days = Math.round((dateFromKey(item.date) - dateFromKey(today)) / DAY_MS);
  return days === 1 ? "明日" : `あと${days}日`;
}
function scheduleSetName(set) {
  return getSetJapaneseName(set.code) || set.name || String(set.code || "").toUpperCase();
}
// Sets released on the same day (a set and its Commander decks) are one entry, named after the main set.
function releaseScheduleItems(sets, today, notes = {}) {
  const from = shiftDateKey(today, -SCHEDULE_PAST_DAYS);
  const byDate = new Map();
  for (const set of sets || []) {
    if (!RELEASE_SET_TYPES.has(set.set_type) || !isDateKey(set.released_at) || set.released_at < from) continue;
    if (!byDate.has(set.released_at)) byDate.set(set.released_at, []);
    byDate.get(set.released_at).push(set);
  }
  return [...byDate].map(([date, group]) => {
    const ordered = [...group].sort((a, b) => RELEASE_MAIN_SET_TYPES.indexOf(a.set_type) - RELEASE_MAIN_SET_TYPES.indexOf(b.set_type) || String(a.code).localeCompare(String(b.code)));
    const main = ordered[0], others = ordered.slice(1);
    const note = ordered.map(set => notes[set.code]).find(Boolean);
    return {
      id: `release-${date}-${main.code}`, type: "release", date, title: scheduleSetName(main),
      detail: [others.length ? `同時発売：${others.map(scheduleSetName).join("、")}` : "", note?.detail || ""].filter(Boolean).join("／"),
      url: note?.url || "", sets: ordered.map(set => set.code),
    };
  });
}
function scheduleItems(today = localDateKey()) {
  const schedule = window.MTG_SCHEDULE || {};
  const from = shiftDateKey(today, -SCHEDULE_PAST_DAYS);
  const official = (schedule.events || []).filter(item => isDateKey(item.date));
  const mine = (state.myEvents || []).filter(item => isDateKey(item.date)).map(item => ({ ...item, type: "mine" }));
  return [...releaseScheduleItems(state.sets, today, schedule.releaseNotes), ...official, ...mine]
    .filter(item => (item.endDate || item.date) >= from)
    .sort((a, b) => a.date.localeCompare(b.date) || Object.keys(SCHEDULE_TYPE_LABELS).indexOf(a.type) - Object.keys(SCHEDULE_TYPE_LABELS).indexOf(b.type));
}

// Cards that leave a format: printed in a leaving set and not in any set that stays. The staying sets are the
// expansions and core sets released since the oldest leaving set (Scryfall's in: matches any printing of a card).
function rotationStayingSets(item, sets) {
  const leaving = new Set(item.leavingSets || []);
  const oldest = (sets || []).filter(set => leaving.has(set.code)).map(set => set.released_at).sort()[0];
  if (!oldest) return null;
  return (sets || []).filter(set => ["expansion", "core"].includes(set.set_type) && set.released_at >= oldest && !leaving.has(set.code)).map(set => set.code).sort();
}
function rotationQuery(item, sets) {
  const staying = rotationStayingSets(item, sets);
  if (!staying) return "";
  return `legal:${item.format} -t:basic (${item.leavingSets.map(code => `in:${code}`).join(" or ")})${staying.map(code => ` -in:${code}`).join("")}`;
}
function rotationCardKey(card) {
  return card?.oracleId || card?.oracle_id || "";
}
function rotationMatcher(rotating) {
  const ids = new Set(rotating?.oracleIds || []), names = new Set(rotating?.names || []);
  return card => {
    const id = rotationCardKey(card);
    if (id) return ids.has(id);
    return Boolean(card?.name) && names.has(normalizeCardName(card.name));
  };
}
// What a rotation takes from this collection and from decks of that format (their latest version; 候補 left out).
function rotationImpact(item, rotating, collection, decks) {
  const leaves = rotationMatcher(rotating);
  const owned = new Map();
  for (const lot of collection || []) {
    const quantity = Math.max(0, Number(lot.quantity || 0));
    if (!quantity || !leaves(lot)) continue;
    const key = rotationCardKey(lot) || normalizeCardName(lot.name);
    if (!owned.has(key)) owned.set(key, { card: lot, quantity: 0 });
    owned.get(key).quantity += quantity;
  }
  const formatName = ROTATION_DECK_FORMATS[item.format];
  const formatDecks = (decks || []).filter(deck => formatName && deck.format === formatName);
  const affected = formatDecks.map(deck => {
    const cards = new Map();
    for (const entry of deckLatestEntries(deck)) {
      const card = cardForDeckEntry(entry);
      const quantity = Number(entry.quantity || 0);
      if (entry.section === "maybe" || !(quantity > 0) || !leaves(card)) continue;
      const key = rotationCardKey(card) || normalizeCardName(card.name);
      if (!cards.has(key)) cards.set(key, { card, quantity: 0 });
      cards.get(key).quantity += quantity;
    }
    return { deck, cards: [...cards.values()] };
  }).filter(result => result.cards.length);
  const byName = (a, b) => nameOf(a.card).localeCompare(nameOf(b.card), "ja");
  return {
    owned: [...owned.values()].sort(byName),
    decks: affected.map(result => ({ ...result, cards: result.cards.sort(byName) })),
    formatDeckCount: formatDecks.length,
  };
}
async function loadRotationCards(item, { force = false } = {}) {
  const query = rotationQuery(item, state.sets);
  const cached = state.rotationCards?.[item.id];
  const fresh = cached && cached.query === query && Date.now() - Number(cached.fetchedAt || 0) < ROTATION_CARDS_MAX_AGE;
  if (!query || rotationLoading.has(item.id) || (fresh && !force) || !navigator.onLine) { renderSchedule(); return; }
  rotationLoading.add(item.id);
  renderSchedule();
  try {
    const result = await fetchAllScryfallSearch(query, { unique: "cards", order: "name" });
    if (result.ok) {
      const cards = result.data.data || [];
      state.rotationCards = { ...(state.rotationCards || {}), [item.id]: {
        query, fetchedAt: Date.now(),
        oracleIds: [...new Set(cards.map(card => card.oracle_id).filter(Boolean))],
        names: [...new Set(cards.map(card => normalizeCardName(card.name)).filter(Boolean))],
      } };
      // A cache, not user data: kept on this device only, never in the backup.
      await appStorage.setItem(KEYS.rotationCards, JSON.stringify(state.rotationCards)).catch(() => {});
    } else if (Number(result.error?.status) === 404) {
      state.rotationCards = { ...(state.rotationCards || {}), [item.id]: { query, fetchedAt: Date.now(), oracleIds: [], names: [] } };
    } else if (!cached) showToast("ローテーションで落ちるカードを取得できませんでした。通信状態を確認してください");
  } finally {
    rotationLoading.delete(item.id);
    renderSchedule();
  }
}
function rotationCardListHtml(rows) {
  return `<ul>${rows.map(row => `<li>${esc(nameOf(row.card))} ×${row.quantity}</li>`).join("")}</ul>`;
}
function rotationImpactHtml(item, today) {
  if ((item.date || "") < today) return "";
  const cached = state.rotationCards?.[item.id];
  if (rotationLoading.has(item.id)) return `<div class="rotation-impact"><p>落ちるカードを確認しています…</p></div>`;
  if (!cached) {
    const reason = !state.sets?.length ? "セット情報がまだないため確認できません。オンラインで開き直してください。" : !navigator.onLine ? "オフラインのため確認できません。" : "";
    return `<div class="rotation-impact"><p>${reason || "落ちるカードを確認できませんでした。"}</p>${reason ? "" : `<button type="button" class="ghost" data-rotation-refresh="${esc(item.id)}">もう一度確認する</button>`}</div>`;
  }
  const impact = rotationImpact(item, cached, state.collection, state.decks);
  const ownedCopies = impact.owned.reduce((sum, row) => sum + row.quantity, 0);
  const formatName = ROTATION_DECK_FORMATS[item.format] || item.format;
  const deckPart = !impact.formatDeckCount
    ? `<p>${esc(formatName)}のデッキはありません。</p>`
    : impact.decks.length
      ? `<details><summary>影響のある${esc(formatName)}のデッキ：${impact.decks.length}個（全${impact.formatDeckCount}個中）</summary>${impact.decks.map(result => `<details class="rotation-deck"><summary>${esc(result.deck.name || "名称未設定のデッキ")}：${result.cards.length}種類・${result.cards.reduce((sum, row) => sum + row.quantity, 0)}枚</summary>${rotationCardListHtml(result.cards)}</details>`).join("")}</details>`
      : `<p>${esc(formatName)}のデッキ${impact.formatDeckCount}個には、落ちるカードは入っていません。</p>`;
  const ownedPart = impact.owned.length
    ? `<details><summary>落ちる所持カード：${impact.owned.length}種類・${ownedCopies}枚</summary>${rotationCardListHtml(impact.owned)}</details>`
    : "<p>落ちる所持カードはありません。</p>";
  return `<div class="rotation-impact"><p><strong>あなたのカードへの影響</strong>（落ちるカード ${cached.oracleIds.length.toLocaleString("ja-JP")}種類・${new Date(cached.fetchedAt).toLocaleDateString("ja-JP")}確認）</p>${deckPart}${ownedPart}<button type="button" class="ghost" data-rotation-refresh="${esc(item.id)}">最新の情報で確認し直す</button></div>`;
}
function scheduleItemHtml(item, today) {
  const past = (item.endDate || item.date) < today;
  const leaving = item.type === "rotation" && item.leavingSets?.length
    ? `<p>落ちるセット：${esc(item.leavingSets.map(code => { const set = (state.sets || []).find(entry => entry.code === code); return set ? scheduleSetName(set) : getSetJapaneseName(code) || code.toUpperCase(); }).join("、"))}</p>`
    : "";
  return `<article class="schedule-item schedule-${item.type}${past ? " past" : ""}">
    <div class="schedule-date"><strong>${esc(formatScheduleDate(item, today))}</strong><small>${esc(scheduleCountdown(item, today))}</small></div>
    <div class="schedule-body"><span class="schedule-type">${SCHEDULE_TYPE_LABELS[item.type] || ""}${item.domestic ? "・国内" : ""}</span><h3>${esc(item.title)}</h3>
      ${item.place ? `<p>${esc(item.place)}</p>` : ""}${item.detail ? `<p>${esc(item.detail)}</p>` : ""}${item.memo ? `<p>${esc(item.memo)}</p>` : ""}${leaving}
      ${item.type === "rotation" ? rotationImpactHtml(item, today) : ""}
      ${/^https:\/\//.test(item.url || "") ? `<a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">公式の発表を開く</a>` : ""}
      ${(item.links || []).filter(link => /^https:\/\//.test(link?.url || "")).map(link => `<a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.label || "関連ページを開く")}</a>`).join("")}
      ${item.type === "mine" ? `<button type="button" class="ghost schedule-delete" data-delete-my-event="${esc(item.id)}">この予定を削除</button>` : ""}
    </div></article>`;
}
function renderSchedule() {
  const dialog = $("#scheduleDialog");
  if (!dialog?.open) return;
  const today = localDateKey();
  dialog.querySelectorAll("[data-schedule-filter]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.scheduleFilter === scheduleFilter)));
  // 国内大会: official events marked domestic in mtg-schedule.js.
  const items = scheduleItems(today).filter(item => !scheduleFilter || (scheduleFilter === "domestic" ? item.type === "event" && item.domestic === true : item.type === scheduleFilter));
  $("#scheduleList").innerHTML = items.map(item => scheduleItemHtml(item, today)).join("") || '<p class="muted">表示する予定はありません。</p>';
  $("#scheduleStatus").textContent = !state.sets?.length ? "発売予定はセット情報を取得してから表示します（オンラインで開き直してください）。" : "";
  $("#scheduleStatus").hidden = !$("#scheduleStatus").textContent;
  const checkedAt = window.MTG_SCHEDULE?.checkedAt;
  $("#scheduleSourceNote").textContent = `大会・ローテーションは公式の発表をもとに手作業で更新しています${checkedAt ? `（最終確認：${checkedAt.replaceAll("-", "/")}）` : ""}。発売予定はScryfallのセット情報から自動で表示します。日付は開催地・発売地の日付です。`;
}
function openSchedule() {
  $("#scheduleDialog").showModal();
  $("#scheduleDialog .dialog-card").scrollTop = 0;
  renderSchedule();
  const today = localDateKey();
  for (const item of window.MTG_SCHEDULE?.events || []) if (item.type === "rotation" && item.date >= today) loadRotationCards(item);
}
async function addMyEvent() {
  const status = $("#myEventStatus");
  const date = $("#myEventDate").value, endDate = $("#myEventEndDate").value, title = $("#myEventTitle").value.trim(), memo = $("#myEventMemo").value.trim();
  if (!isDateKey(date)) { status.textContent = "日付を入力してください"; return; }
  if (!title) { status.textContent = "予定の名前を入力してください"; return; }
  if (endDate && (!isDateKey(endDate) || endDate < date)) { status.textContent = "終了日は開始日以降にしてください"; return; }
  const previous = state.myEvents;
  state.myEvents = [...(state.myEvents || []), { id: uid(), date, ...(endDate && endDate !== date ? { endDate } : {}), title, ...(memo ? { memo } : {}), createdAt: Date.now() }];
  try {
    if (!(await persist(["myEvents"]))) { status.textContent = "別の画面で保存された内容があったため、追加していません。もう一度お試しください。"; renderSchedule(); return; }
  } catch {
    state.myEvents = previous;
    status.textContent = "保存できませんでした。端末の空き容量を確認してください。";
    return;
  }
  ["#myEventDate", "#myEventEndDate", "#myEventTitle", "#myEventMemo"].forEach(selector => { $(selector).value = ""; });
  status.textContent = `「${title}」を追加しました`;
  renderSchedule();
}
async function deleteMyEvent(id) {
  const target = (state.myEvents || []).find(item => item.id === id);
  if (!target || !confirm(`「${target.title}」を削除しますか？`)) return;
  const previous = state.myEvents;
  state.myEvents = state.myEvents.filter(item => item.id !== id);
  try {
    if (!(await persist(["myEvents"]))) showToast("別の画面で保存された内容があったため、削除していません。もう一度お試しください。");
    else showToast("予定を削除しました");
  } catch {
    state.myEvents = previous;
    showToast("削除できませんでした。");
  }
  renderSchedule();
}

function backupPayload() {
  const scannerDrafts = scannerDraftsSaved()?.events || [];
  return {
    version: 2,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    counts: {
      collectionLots: state.collection.length,
      totalCards: state.collection.reduce((sum, card) => sum + Number(card.quantity || 0), 0),
      decks: state.decks.length,
      scannerDrafts: scannerDrafts.length,
    },
    collection: state.collection,
    decks: state.decks,
    purchases: state.purchases,
    priceCache: state.priceCache || {},
    fx: state.fx,
    favoriteGroups: state.favoriteGroups,
    myEvents: state.myEvents,
    scannerDrafts,
    settings: { defaultCardLanguage: state.defaultCardLanguage, deckDisplayMode: state.deckDisplayMode, deckCardLayout: state.deckCardLayout, deckSameName: state.deckSameName, deckSortKeys: deckSortKeysOf(state.deckSortKeys), deckSortKeepLands: state.deckSortKeepLands, purchasePriceDisplay: state.purchasePriceDisplay, backgroundTheme: state.backgroundTheme, priceSourceMode: priceSourceMode() },
  };
}

function saveBackupMeta() {
  state.backupMeta = { lastExportedAt: Date.now() };
  appStorage.setItem(KEYS.backupMeta, JSON.stringify(state.backupMeta));
  renderBackupSummary();
}

async function exportBackup() {
  // The scanner may have changed its list since this screen started: read the saved one.
  await appStorage.refreshItem(SCANNER_DRAFTS_KEY).catch(() => {});
  const payload = backupPayload();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob); link.download = `mtg-pocket-${backupFileStamp()}.json`; link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  saveBackupMeta();
  showToast("バックアップを保存しました");
}

async function importBackup(file) {
  let data, purchases;
  try {
    data = JSON.parse(await file.text());
    const isRecord = item => item !== null && typeof item === "object" && !Array.isArray(item);
    if (!isRecord(data) || !Array.isArray(data.collection) || !Array.isArray(data.decks) || !data.collection.every(isRecord) || !data.decks.every(isRecord)) throw new Error();
    purchases = data.purchases === undefined ? state.purchases : validatePurchases(data.purchases);
    if (data.scannerDrafts !== undefined && (!Array.isArray(data.scannerDrafts) || !data.scannerDrafts.every(isRecord))) throw new Error();
    if (data.myEvents !== undefined && (!Array.isArray(data.myEvents) || !data.myEvents.every(isRecord))) throw new Error();
  } catch { showToast("正しいバックアップファイルではありません"); els.importInput.value = ""; return; }
  const incomingTotal = data.collection.reduce((sum, card) => sum + Number(card.quantity || 0), 0);
  const currentTotal = state.collection.reduce((sum, card) => sum + Number(card.quantity || 0), 0);
  const exportedAt = data.exportedAt ? new Date(data.exportedAt).toLocaleString("ja-JP") : "不明";
  const message = [
    "バックアップを復元すると、現在この端末にあるデータは置き換わります。",
    "",
    `復元するデータ：所持${incomingTotal}枚 / ${data.collection.length}種類、デッキ${data.decks.length}件`,
    `バックアップ作成日時：${exportedAt}`,
    "",
    `現在のデータ：所持${currentTotal}枚 / ${state.collection.length}種類、デッキ${state.decks.length}件`,
    "",
    data.purchases === undefined ? "このバックアップには購入予定がないため、現在の購入予定は維持します。" : `購入予定：${purchases.length}種類に置き換えます。`,
    data.scannerDrafts === undefined ? "このバックアップにはスキャンの仮リストがないため、現在の仮リストは維持します。" : `スキャンの仮リスト：${data.scannerDrafts.length}件に置き換えます。`,
    data.myEvents === undefined ? "このバックアップには自分の予定がないため、現在の予定は維持します。" : `自分の予定：${data.myEvents.length}件に置き換えます。`,
    "復元してよろしいですか？",
  ].join("\n");
  if (!confirm(message)) { els.importInput.value = ""; return; }
  // Prepare and save the restored data first; on any failure put the current data back untouched.
  const restoredFields = ["purchases", "collection", "decks", "priceCache", "fx", "favoriteGroups", "priceSourceMode", "myEvents"];
  const previous = Object.fromEntries(restoredFields.map(field => [field, state[field]]));
  try {
    state.purchases = purchases;
    state.collection = data.collection;
    state.decks = data.decks;
    state.priceCache = data.priceCache && typeof data.priceCache === "object" ? data.priceCache : {};
    if (data.fx && typeof data.fx === "object") state.fx = data.fx;
    state.favoriteGroups = Array.isArray(data.favoriteGroups) ? data.favoriteGroups : [];
    if (Array.isArray(data.myEvents)) state.myEvents = data.myEvents;
    if (data.settings?.priceSourceMode) state.priceSourceMode = data.settings.priceSourceMode;
    normalizeCollectionConditions();
    normalizeFavoriteGroups();
    // Restoring intentionally replaces whatever another screen saved.
    await persist(["collection", "decks", "fx", "priceCache", "cardTrader", "wisdomGuild", "favoriteGroups", "priceSourceMode", "purchases", "myEvents"], { force: true });
  } catch {
    Object.assign(state, previous);
    renderFavoriteGroupOptions(); renderCollection(); renderDecks(); renderPurchases();
    showToast("バックアップを復元できませんでした。現在のデータは変更していません。", { sticky: true });
    els.importInput.value = "";
    return;
  }
  let draftsRestored = true;
  if (Array.isArray(data.scannerDrafts)) {
    // Keep the scanner's own log and bump its revision; the scanner frame is released so it rereads the list.
    try {
      await appStorage.refreshItem(SCANNER_DRAFTS_KEY);
      const current = scannerDraftsSaved();
      await appStorage.writeBatch([[SCANNER_DRAFTS_KEY, JSON.stringify({ events: data.scannerDrafts, logs: current?.logs || [], revision: Number(current?.revision || 0) + 1 })]], { force: true });
      window.mtgScannerHost?.release?.();
    } catch { draftsRestored = false; }
  }
  // Display preferences are applied only after the data itself has been saved.
  if (["ja", "en"].includes(data.settings?.defaultCardLanguage)) {
    await appStorage.setItem(KEYS.defaultCardLanguage, data.settings.defaultCardLanguage);
    state.defaultCardLanguage = data.settings.defaultCardLanguage;
    applyDefaultCardLanguage();
  }
  if (["split", "merged"].includes(data.settings?.deckDisplayMode)) {
    await appStorage.setItem(KEYS.deckDisplayMode, data.settings.deckDisplayMode);
    state.deckDisplayMode = data.settings.deckDisplayMode;
    $("#deckDisplayMode").value = state.deckDisplayMode;
  }
  if (Array.isArray(data.settings?.deckSortKeys)) {
    state.deckSortKeys = deckSortKeysOf(data.settings.deckSortKeys);
    await appStorage.setItem(KEYS.deckSortKeys, JSON.stringify(state.deckSortKeys));
  }
  if (typeof data.settings?.deckSortKeepLands === "boolean") {
    state.deckSortKeepLands = data.settings.deckSortKeepLands;
    await appStorage.setItem(KEYS.deckSortKeepLands, state.deckSortKeepLands ? "1" : "0");
  }
  if (["tile", "stack", "list"].includes(data.settings?.deckCardLayout)) {
    await appStorage.setItem(KEYS.deckCardLayout, data.settings.deckCardLayout);
    state.deckCardLayout = data.settings.deckCardLayout;
    updateDeckLayoutSwitch();
  }
  if (["separate", "grouped"].includes(data.settings?.deckSameName)) {
    await appStorage.setItem(KEYS.deckSameName, data.settings.deckSameName);
    state.deckSameName = data.settings.deckSameName;
    $("#deckSameName").value = state.deckSameName;
  }
  if (["shown", "hidden"].includes(data.settings?.purchasePriceDisplay)) {
    await appStorage.setItem(KEYS.purchasePriceDisplay, data.settings.purchasePriceDisplay);
    state.purchasePriceDisplay = data.settings.purchasePriceDisplay;
    $("#purchasePriceDisplay").value = state.purchasePriceDisplay;
  }
  if (data.settings?.backgroundTheme && BACKGROUND_THEMES[data.settings.backgroundTheme]) {
    applyBackgroundTheme(data.settings.backgroundTheme, { persist: true });
  }
  renderFavoriteGroupOptions(); renderCollection(); renderDecks(); renderPurchases(); renderBackupSummary();
  showToast(draftsRestored ? "バックアップを復元しました" : "バックアップを復元しました。スキャンの仮リストだけは復元できませんでした。", { sticky: !draftsRestored });
  els.importInput.value = "";
}

const backToTop = $("#backToTop");
function updateBackToTop() { backToTop.hidden = window.scrollY < 400; }
window.addEventListener("scroll", updateBackToTop, { passive: true });
window.addEventListener("pageshow", updateBackToTop);
backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }));
updateBackToTop();
document.querySelectorAll(".bottom-nav button[data-view]").forEach(button => button.addEventListener("click", () => showView(button.dataset.view)));
window.addEventListener("popstate", event => {
  const entry = event.state || {};
  if (entry.overlay !== "scanner" && window.mtgScannerHost?.visible) window.mtgScannerHost.close();
  if (entry.overlay !== "set" && !$("#setContents").hidden) closeSetContents();
  const view = entry.view || HOME_VIEW;
  if (view !== activeViewName()) showView(view, { fromHistory: true });
});
// After a reload, return to the saved tab; an overlay (scanner, set contents) is not restored, so step back past it.
if (history.state?.overlay) history.back();
else if (history.state?.view && history.state.view !== activeViewName()) showView(history.state.view, { fromHistory: true });
document.addEventListener("contextmenu", event => {
  if (event.target?.closest?.(".deck-content-card, .collection-image-card, .collection-card-open")) {
    event.preventDefault();
  }
}, { capture: true });
renderFavoriteGroupOptions();
initAdvancedSearchUi();
initDeckAdvancedSearchUi();
function applyDefaultCardLanguage() {
  for (const id of ["defaultCardLanguage", "searchLanguage", "deckSearchLanguage"]) {
    const input = $("#" + id); if (input) input.value = state.defaultCardLanguage;
  }
  updateAdvancedSearchSummary();
  updateDeckAdvancedSearchSummary();
}
applyDefaultCardLanguage();
$("#deckDisplayMode").value = state.deckDisplayMode;
$("#deckDisplayMode").addEventListener("change", async event => {
  const value = event.target.value === "merged" ? "merged" : "split";
  const status = $("#deckDisplayModeStatus");
  try {
    await appStorage.setItem(KEYS.deckDisplayMode, value);
    state.deckDisplayMode = value;
    if (state.editingDeck && els.deckDialog.open) renderDeckEditor();
    status.textContent = "保存しました";
  } catch {
    event.target.value = state.deckDisplayMode;
    status.textContent = "保存できませんでした。端末の保存状態を確認してください。";
  }
});
$("#deckSameName").value = state.deckSameName;
$("#deckSameName").addEventListener("change", async event => {
  const value = event.target.value === "grouped" ? "grouped" : "separate";
  const status = $("#deckSameNameStatus");
  try {
    await appStorage.setItem(KEYS.deckSameName, value);
    state.deckSameName = value;
    deckOpenGroups.clear();
    if (state.editingDeck && els.deckDialog.open) renderDeckEditor();
    status.textContent = "保存しました";
  } catch {
    event.target.value = state.deckSameName;
    status.textContent = "保存できませんでした。端末の保存状態を確認してください。";
  }
});
updateDeckLayoutSwitch();
document.querySelectorAll("[data-deck-layout]").forEach(button => button.addEventListener("click", () => setDeckCardLayout(button.dataset.deckLayout)));
$("#purchasePriceDisplay").value = state.purchasePriceDisplay;
$("#purchasePriceDisplay").addEventListener("change", async event => {
  const value = event.target.value === "hidden" ? "hidden" : "shown";
  const status = $("#purchasePriceDisplayStatus");
  try {
    await appStorage.setItem(KEYS.purchasePriceDisplay, value);
    state.purchasePriceDisplay = value;
    renderPurchases();
    if (value === "shown") refreshPurchasePrices();
    status.textContent = "保存しました";
  } catch {
    event.target.value = state.purchasePriceDisplay;
    status.textContent = "保存できませんでした。端末の保存状態を確認してください。";
  }
});
$("#defaultCardLanguage").addEventListener("change", async event => {
  const value = event.target.value === "ja" ? "ja" : "en";
  const status = $("#defaultCardLanguageStatus");
  try {
    await appStorage.setItem(KEYS.defaultCardLanguage, value);
    state.defaultCardLanguage = value;
    applyDefaultCardLanguage();
    status.textContent = "保存しました";
  } catch {
    event.target.value = state.defaultCardLanguage;
    status.textContent = "保存できませんでした。端末の保存状態を確認してください。";
  }
});
els.deckSearchSetIncludeExtras?.closest("label")?.remove();
els.searchButton.addEventListener("click", searchCards);
els.searchResults.addEventListener("click", event => {
  const button = event.target.closest(".search-result");
  const group = button && state.searchGroups[Number(button.dataset.index)];
  if (group) openCardDialog(group.card);
});
$("#moreSearchResults").addEventListener("click", () => {
  searchRenderLimit += 50;
  renderSearchResults(true);
});
els.clearSearchResults?.addEventListener("click", clearSearchResults);
els.cardSearch.addEventListener("keydown", event => { if (event.key === "Enter") searchCards(); });
els.searchSet.addEventListener("keydown", event => { if (event.key === "Enter") searchCards(); });
els.searchSetIncludeExtras?.addEventListener("change", renderSetSelects);
els.clearSearchFilters.addEventListener("click", () => {
  els.searchMatch.value = "partial"; els.searchColor.value = ""; els.searchMana.value = ""; els.searchType.value = ""; els.searchSet.value = ""; if (els.searchSetIncludeExtras) els.searchSetIncludeExtras.checked = false; renderSetSelects();
  const resetIds = ["searchLanguage", "searchOracleText", "searchFormat", "searchSubtype", "searchRarity"];
  resetIds.forEach(id => { const field = $(`#${id}`); if (field) field.value = id === "searchLanguage" ? state.defaultCardLanguage : ""; });
  const colorMode = $("#searchColorMode"); if (colorMode) colorMode.value = "and";
  document.querySelectorAll("[data-search-color]").forEach(input => { input.checked = false; });
  updateAdvancedSearchSummary();
});
els.collectionFilter.addEventListener("input", () => { resetCollectionRenderLimit(); renderCollection(); });
els.openCollectionAdvanced?.addEventListener("click", () => {
  updateCollectionFilterSummary();
  els.collectionFilterDialog?.showModal();
});
els.closeCollectionAdvanced?.addEventListener("click", () => els.collectionFilterDialog?.close());
$("#applyCollectionFilters").addEventListener("click", () => els.collectionFilterDialog?.close());
$("#collectionSetQuery").addEventListener("keydown", event => { if (event.key === "Enter") event.preventDefault(); });
[els.collectionColor, els.collectionMana, els.collectionType].forEach(group => group.addEventListener("click", event => {
  const chip = event.target.closest("[data-value]");
  if (!chip) return;
  chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
  showFilteredCollection();
}));
$("#collectionColorRange").addEventListener("click", event => {
  const chip = event.target.closest("[data-value]");
  if (!chip) return;
  setFilterChipValues($("#collectionColorRange"), [chip.dataset.value]);
  showFilteredCollection();
});
els.collectionViewMode.value = state.collectionViewMode;
els.collectionViewMode.addEventListener("change", () => {
  state.collectionViewMode = els.collectionViewMode.value;
  appStorage.setItem(KEYS.collectionViewMode, state.collectionViewMode);
  resetCollectionRenderLimit();
  renderCollection();
});
if (els.collectionPriceDisplayMode) {
  els.collectionPriceDisplayMode.value = state.collectionPriceDisplayMode;
  els.collectionPriceDisplayMode.addEventListener("change", () => {
    state.collectionPriceDisplayMode = els.collectionPriceDisplayMode.value;
    appStorage.setItem(KEYS.collectionPriceDisplayMode, state.collectionPriceDisplayMode);
    resetCollectionRenderLimit();
    renderCollection();
  });
}
document.querySelectorAll("[data-collection-price-mode]").forEach(button => button.addEventListener("click", () => {
  state.collectionPriceDisplayMode = button.dataset.collectionPriceMode;
  appStorage.setItem(KEYS.collectionPriceDisplayMode, state.collectionPriceDisplayMode);
  resetCollectionRenderLimit();
  renderCollection();
}));
[els.collectionPriceFilter, els.collectionFavoriteGroup].filter(Boolean).forEach(filter => filter.addEventListener("change", () => { resetCollectionRenderLimit(); renderCollection(); }));
function showFilteredCollection() {
  if (state.collectionViewMode === "hidden") {
    state.collectionViewMode = "detail";
    els.collectionViewMode.value = "detail";
    appStorage.setItem(KEYS.collectionViewMode, "detail");
  }
  resetCollectionRenderLimit(); renderCollection();
}
[$("#collectionSetFilter"), $("#collectionFormat")].forEach(select => select.addEventListener("change", showFilteredCollection));
$("#collectionSetQuery").addEventListener("input", () => updateCollectionSetFilter(getAllKnownSets()));
$("#collectionSetOptions").addEventListener("click", event => {
  const button = event.target.closest("[data-collection-set]");
  if (!button) return;
  $("#collectionSetFilter").value = button.dataset.collectionSet;
  $("#collectionSetPicker").open = false;
  showFilteredCollection();
});
$("#clearCollectionSet").addEventListener("click", () => {
  $("#collectionSetFilter").value = ""; $("#collectionSetQuery").value = "";
  showFilteredCollection();
});
$("#showSameNameCollection").addEventListener("click", showSameNameCollection);
$("#clearSameNameCollection").addEventListener("click", () => { clearSameNameCollection(); showFilteredCollection(); });
$("#collectionUnderFour").addEventListener("change", showFilteredCollection);
$("#collectionFoilOnly").addEventListener("change", showFilteredCollection);
$("#collectionReservedOnly").addEventListener("change", showFilteredCollection);
// The dialog keeps its scroll position when closed, so it is put back at the top each time it opens.
$("#openReservedList").addEventListener("click", () => {
  const scroller = $("#reservedListDialog .dialog-card");
  $("#reservedListDialog").showModal();
  scroller.scrollTop = 0;
  $("#reservedListTop").hidden = true;
  loadReservedList();
});
$("#reservedListDialog .dialog-card").addEventListener("scroll", event => { $("#reservedListTop").hidden = event.currentTarget.scrollTop < 400; }, { passive: true });
$("#reservedListTop").addEventListener("click", () => {
  $("#reservedListDialog .dialog-card").scrollTop = 0;
  $("#reservedListTop").hidden = true;
});
$("#reservedListSets").addEventListener("toggle", event => {
  const details = event.target.closest?.("details[data-set]"), set = details?.dataset.set;
  if (!set || $("#reservedListQuery").value.trim()) return;
  if (!details.open) { reservedListView.openSets.delete(set); return; }
  reservedListView.openSets = new Set([set]);
  let closedAbove = false;
  document.querySelectorAll("#reservedListSets details[data-set][open]").forEach(other => {
    if (other === details) return;
    if (other.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING) closedAbove = true;
    other.open = false;
  });
  // A group closing above moves the opened one up; keep its heading in view.
  if (closedAbove) details.querySelector("summary").scrollIntoView({ block: "nearest" });
}, true);
$("#closeReservedList").addEventListener("click", () => $("#reservedListDialog").close());
$("#openBanList").addEventListener("click", openBanList);
$("#deckBracket").addEventListener("click", event => {
  const button = event.target.closest("[data-bracket-list]");
  if (button) (button.dataset.bracketList === "gameChangers" ? openGameChangers() : openBracketList(button.dataset.bracketList));
});
$("#closeBracketList").addEventListener("click", () => $("#bracketListDialog").close());
$("#bracketListQuery").addEventListener("input", () => { bracketListView.shown = {}; renderBracketList(); });
$("#bracketListDialog .dialog-card").addEventListener("scroll", event => { $("#bracketListTop").hidden = event.currentTarget.scrollTop < 400; }, { passive: true });
$("#bracketListTop").addEventListener("click", () => { $("#bracketListDialog .dialog-card").scrollTop = 0; });
$("#bracketListGroups").addEventListener("click", event => {
  const more = event.target.closest("[data-bracket-more]"), card = event.target.closest("[data-ban-card]");
  if (more) { const key = more.dataset.bracketMore; bracketListView.shown[key] = (bracketListView.shown[key] || BRACKET_COMBO_PAGE) + BRACKET_COMBO_PAGE * 2; renderBracketList(); }
  if (card) openReservedListCard(card.dataset.banCard, $("#bracketListStatus"));
});
document.querySelectorAll(".card-list-view").forEach(group => group.addEventListener("click", event => {
  const view = event.target.closest("[data-card-list-view]")?.dataset.cardListView;
  if (!view || view === cardListView) return;
  cardListView = view;
  appStorage.setItem(CARD_LIST_VIEW_KEY, view);
  paintCardListView();
  if ($("#bracketListDialog").open) renderBracketList();
  if ($("#gameChangerDialog").open) renderGameChangers();
}));
paintCardListView();
$("#openGameChangers").addEventListener("click", openGameChangers);
$("#closeGameChangers").addEventListener("click", () => $("#gameChangerDialog").close());
$("#gameChangerQuery").addEventListener("input", () => renderGameChangers());
$("#retryGameChangers").addEventListener("click", () => loadGameChangers(true));
$("#gameChangerDialog .dialog-card").addEventListener("scroll", event => { $("#gameChangerTop").hidden = event.currentTarget.scrollTop < 400; }, { passive: true });
$("#gameChangerTop").addEventListener("click", () => { $("#gameChangerDialog .dialog-card").scrollTop = 0; });
$("#gameChangerGroups").addEventListener("click", event => {
  const button = event.target.closest("[data-ban-card]");
  if (button) openReservedListCard(button.dataset.banCard, $("#gameChangerStatus"));
});
$("#closeBanList").addEventListener("click", () => $("#banListDialog").close());
$("#banListFormat").addEventListener("change", event => loadBanList(event.target.value));
$("#banListQuery").addEventListener("input", () => renderBanList());
$("#retryBanList").addEventListener("click", () => loadBanList($("#banListFormat").value, true));
$("#banListDialog .dialog-card").addEventListener("scroll", event => { $("#banListTop").hidden = event.currentTarget.scrollTop < 400; }, { passive: true });
$("#banListTop").addEventListener("click", () => { $("#banListDialog .dialog-card").scrollTop = 0; });
$("#banListGroups").addEventListener("click", event => {
  const button = event.target.closest("[data-ban-card]");
  if (button) openReservedListCard(button.dataset.banCard, $("#banListStatus"));
});
$("#openSchedule").addEventListener("click", openSchedule);
$("#closeSchedule").addEventListener("click", () => $("#scheduleDialog").close());
$("#scheduleDialog .schedule-filters").addEventListener("click", event => {
  const button = event.target.closest("[data-schedule-filter]");
  if (!button) return;
  scheduleFilter = button.dataset.scheduleFilter;
  renderSchedule();
});
$("#scheduleList").addEventListener("click", event => {
  const remove = event.target.closest("[data-delete-my-event]");
  if (remove) { deleteMyEvent(remove.dataset.deleteMyEvent); return; }
  const refresh = event.target.closest("[data-rotation-refresh]");
  if (refresh) { const item = (window.MTG_SCHEDULE?.events || []).find(entry => entry.id === refresh.dataset.rotationRefresh); if (item) loadRotationCards(item, { force: true }); }
});
$("#addMyEvent").addEventListener("click", addMyEvent);
$("#closePurchaseArtworks").addEventListener("click", () => $("#purchaseArtworksDialog").close());
$("#purchaseArtworksList").addEventListener("click", event => {
  const lot = purchaseArtworkLots[Number(event.target.closest(".purchase-artwork")?.dataset.index)];
  if (!lot) return;
  $("#purchaseArtworksDialog").close();
  openOwnedCard(lot);
});
$("#retryReservedList").addEventListener("click", () => loadReservedList(true));
$("#reservedListQuery").addEventListener("input", renderReservedList);
$("#reservedListSets").addEventListener("click", event => {
  const button = event.target.closest("[data-reserved-id]");
  if (button) openReservedListCard(button.dataset.reservedId);
});
els.collectionFavoritesOnly.addEventListener("change", () => { resetCollectionRenderLimit(); renderCollection(); });
els.clearCollectionFilters.addEventListener("click", () => {
  $("#collectionUnderFour").checked = false;
  $("#collectionFoilOnly").checked = false;
  $("#collectionReservedOnly").checked = false;
  clearSameNameCollection(false);
  $("#collectionFormat").value = ""; $("#collectionSetQuery").value = ""; $("#collectionSetFilter").value = ""; resetCollectionChipFilters(); els.collectionPriceFilter.value = ""; if (els.collectionFavoriteGroup) els.collectionFavoriteGroup.value = ""; els.collectionFavoritesOnly.checked = false; resetCollectionRenderLimit(); renderCollection();
});
els.resetCollectionSort.addEventListener("click", resetCollectionSortOrder);
els.addCardButton.addEventListener("click", saveSelectedCardQuantity);
els.addCardToDeckButton.addEventListener("click", addSelectedCardToDeck);
els.favoriteCardButton?.addEventListener("click", toggleSelectedFavorite);
els.refreshCardPriceButton?.addEventListener("click", refreshSelectedCardTraderPrice);
els.saveManualPriceButton?.addEventListener("click", saveSelectedManualPrice);
els.clearManualPriceButton?.addEventListener("click", clearSelectedManualPrice);
els.savePurchasePriceButton?.addEventListener("click", saveSelectedPurchasePrice);
els.clearPurchasePriceButton?.addEventListener("click", clearSelectedPurchasePrice);
els.deleteCardButton.addEventListener("click", deleteSelectedOwned);
els.deckTokenPanel.addEventListener("toggle", () => { if (els.deckTokenPanel.open) refreshDeckTokens(); });
els.deckTokenList.addEventListener("click", event => {
  const row = event.target.closest("[data-token-index]");
  if (row) openTokenImage(Number(row.dataset.tokenIndex));
});
$("#tokenImageDialog").addEventListener("click", () => $("#tokenImageDialog").close());
els.deckTokenLanguage.addEventListener("click", event => {
  const language = event.target.closest("[data-token-language]")?.dataset.tokenLanguage;
  if (!language) return;
  deckTokenLanguage = language;
  appStorage.setItem(DECK_TOKEN_LANGUAGE_KEY, language);
  renderDeckTokens();
});
els.cardDeckUsageList.addEventListener("click", event => {
  const button = event.target.closest("[data-open-deck]");
  if (!button) return;
  els.cardDialog.close();
  openDeck(button.dataset.openDeck);
});
els.createFavoriteGroupButton?.addEventListener("click", createFavoriteGroup);
els.manageFavoriteGroupsButton?.addEventListener("click", openFavoriteGroupManager);
els.closeFavoriteGroupManager?.addEventListener("click", () => els.favoriteGroupManagerDialog?.close());
els.manageFavoriteGroupSelect?.addEventListener("change", () => {
  favoriteGroupRenameOpen = false;
  favoriteGroupManagerMode = "view";
  favoriteGroupManagerQuery = "";
  renderFavoriteGroupManager(els.manageFavoriteGroupSelect.value);
});
els.toggleFavoriteGroupRename?.addEventListener("click", () => {
  favoriteGroupRenameOpen = !favoriteGroupRenameOpen;
  renderFavoriteGroupManager(els.manageFavoriteGroupSelect?.value || "");
  if (favoriteGroupRenameOpen) setTimeout(() => els.manageFavoriteGroupName?.focus(), 0);
});
els.toggleFavoriteGroupAdd?.addEventListener("click", () => {
  favoriteGroupManagerMode = favoriteGroupManagerMode === "add" ? "view" : "add";
  favoriteGroupManagerQuery = "";
  renderFavoriteGroupManager(els.manageFavoriteGroupSelect?.value || "");
  if (favoriteGroupManagerMode === "add") setTimeout(() => els.manageFavoriteGroupSearch?.focus(), 0);
});
els.saveFavoriteGroupName?.addEventListener("click", saveManagedFavoriteGroupName);
els.manageFavoriteGroupName?.addEventListener("keydown", event => {
  if (event.key === "Enter") { event.preventDefault(); saveManagedFavoriteGroupName(); }
});
els.manageFavoriteGroupSearch?.addEventListener("input", () => {
  favoriteGroupManagerQuery = els.manageFavoriteGroupSearch.value.trim();
  renderFavoriteGroupManager(els.manageFavoriteGroupSelect?.value || "");
});
els.deleteManagedFavoriteGroup?.addEventListener("click", () => {
  const id = els.manageFavoriteGroupSelect?.value || "";
  deleteFavoriteGroup(id);
});
els.newFavoriteGroupName?.addEventListener("keydown", event => {
  if (event.key === "Enter") { event.preventDefault(); createFavoriteGroup(); }
});
els.decrementQuantity.addEventListener("pointerdown", event => { event.preventDefault(); stepSelectedCardQuantity(-1); });
els.incrementQuantity.addEventListener("pointerdown", event => { event.preventDefault(); stepSelectedCardQuantity(1); });
els.decrementQuantity.addEventListener("click", event => { if (event.detail === 0) stepSelectedCardQuantity(-1); });
els.incrementQuantity.addEventListener("click", event => { if (event.detail === 0) stepSelectedCardQuantity(1); });
els.variantFilter.addEventListener("change", loadCardVariantLanguage);
els.variantSetQuery.addEventListener("input", () => {
  // While the printings are still loading, the list picks the text up when it is drawn.
  if (!state.cardVariants.length) return;
  state.variantRenderLimit = VARIANT_RENDER_LIMIT;
  renderVariantGallery();
});
els.deckEntryVariantSetQuery.addEventListener("input", () => {
  if (!state.deckEntryVariants.length) return;
  deckVariantRenderLimit = VARIANT_RENDER_LIMIT;
  renderDeckEntryVariantGallery();
});
// Enter closes the phone keyboard; by default it would submit the form and close the dialog.
[els.variantSetQuery, els.deckEntryVariantSetQuery].forEach(input => input.addEventListener("keydown", event => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  if (!event.isComposing) input.blur();
}));
$("#openCardVariants").addEventListener("click", openCardVariantPicker);
// The card's picture opens the same list, as the picture in the deck editor does.
els.cardPreview.addEventListener("click", event => { if (event.target.closest(".card-detail-image")) openCardVariantPicker(); });
els.cardPreview.addEventListener("keydown", event => {
  if (!["Enter", " "].includes(event.key) || !event.target.closest(".card-detail-image")) return;
  event.preventDefault();
  openCardVariantPicker();
});
els.cardLanguage.addEventListener("change", () => changeCardLanguage(els.cardLanguage.value));
[els.cardFinish, els.cardCondition, els.cardLocation].forEach(field => field.addEventListener("change", followFormOwnedLot));
// A late close event must not empty the picker after it was reopened from the card dialog.
$("#cardVariantDialog").addEventListener("close", () => { if ($("#cardVariantDialog").open) return; ++variantPickerRequestId; els.cardVariants.replaceChildren(); });
// In the card dialog, ← goes back one step and × closes the whole dialog:
// the picker's ← returns to the card, its × closes the picker and the card.
$("#variantBackToCard").addEventListener("click", () => $("#cardVariantDialog").close());
$("#closeVariantAndCard").addEventListener("click", () => { $("#cardVariantDialog").close(); els.cardDialog.close(); });
// The card's × closes it; its ← (shown only after picking a print) goes back to the print picker.
$("#cardBackToVariants").addEventListener("click", () => { if (returnToVariantPicker) reopenCardVariantPicker(); });
els.cardDialog.addEventListener("cancel", event => {
  if (!returnToVariantPicker || $("#cardVariantDialog").open) return;
  event.preventDefault();
  reopenCardVariantPicker();
});
els.cardDialog.addEventListener("close", () => { setVariantPickerReturn(null); });
$("#newDeckButton").addEventListener("click", newDeck);
els.deckExportPanel?.addEventListener("toggle", renderDeckExportPreview);
els.deckExportFormat?.addEventListener("change", () => {
  // XMage opens a .dck file.
  if (els.deckExportFormat.value === "xmage") els.deckExportMethod.value = "download";
  renderDeckExportPreview();
});
els.deckExportMethod?.addEventListener("change", renderDeckExportPreview);
els.deckExportButton?.addEventListener("click", runDeckExport);
$("#openCollectionImport").addEventListener("click", openCollectionImport);
$("#closeCollectionImport").addEventListener("click", () => $("#collectionImportDialog").close());
$("#collectionImportDialog").addEventListener("close", closeCollectionImport);
$("#collectionImportText").addEventListener("input", () => resetCollectionImport());
$("#chooseCollectionImportFile").addEventListener("click", () => $("#collectionImportInput").click());
$("#collectionImportInput").addEventListener("change", async event => {
  try { await chooseCollectionImportFile(event.target.files?.[0]); }
  catch (error) { console.error(error); $("#collectionImportMessage").textContent = "ファイルを読み込めませんでした"; }
  finally { event.target.value = ""; }
});
$("#checkCollectionImport").addEventListener("click", checkCollectionImport);
$("#collectionImportMode").addEventListener("change", renderCollectionImportPlan);
$("#collectionImportLocation").addEventListener("change", renderCollectionImportPlan);
$("#runCollectionImport").addEventListener("click", runCollectionImport);
$("#undoCollectionImport").addEventListener("click", undoCollectionImport);
$("#openCollectionExport").addEventListener("click", openCollectionExport);
$("#closeCollectionExport").addEventListener("click", () => $("#collectionExportDialog").close());
$("#collectionExportFormat").addEventListener("change", () => { $("#collectionExportStatus").textContent = ""; renderCollectionExport(); });
$("#collectionExportScope").addEventListener("change", () => { $("#collectionExportStatus").textContent = ""; renderCollectionExport(); });
$("#downloadCollectionExport").addEventListener("click", downloadCollectionExport);
$("#copyCollectionExport").addEventListener("click", copyCollectionExport);
$("#openDeckImport").addEventListener("click", openDeckImport);
$("#closeDeckImport").addEventListener("click", () => $("#deckImportDialog").close());
$("#deckImportDialog").addEventListener("close", cancelDeckImport);
$("#openDeckImportHelp").addEventListener("click", () => { $("#deckImportHelpDialog").showModal(); $("#deckImportHelpDialog .dialog-card").scrollTop = 0; });
$("#closeDeckImportHelp").addEventListener("click", () => $("#deckImportHelpDialog").close());
$("#openDeckImportNotes").addEventListener("click", () => { $("#deckImportNotesDialog").showModal(); $("#deckImportNotesDialog .dialog-card").scrollTop = 0; });
$("#closeDeckImportNotes").addEventListener("click", () => $("#deckImportNotesDialog").close());
$("#chooseDeckImportFile").addEventListener("click", () => els.deckImportInput.click());
$("#deckImportText").addEventListener("input", () => { $("#deckImportMessage").textContent = ""; renderDeckImportSummary(); });
$("#deckImportName").addEventListener("keydown", event => { if (event.key === "Enter") event.preventDefault(); });
$("#runDeckImport").addEventListener("click", runDeckImport);
els.deckImportInput.addEventListener("change", async event => {
  try { await chooseDeckImportFile(event.target.files?.[0]); }
  catch (error) { console.error(error); $("#deckImportMessage").textContent = "ファイルを読み込めませんでした"; }
  finally { event.target.value = ""; }
});
document.querySelectorAll("[data-deck-tab]").forEach(button => button.addEventListener("click", () => setDeckTab(button.dataset.deckTab)));
$("#inUseCardSearch").addEventListener("input", renderInUseCards);
["#inUseColor", "#inUseMana", "#inUseType"].forEach(selector => $(selector).addEventListener("change", renderInUseCards));
$("#openInUseAdvanced").addEventListener("click", event => {
  const panel = $("#inUseAdvancedPanel");
  panel.hidden = !panel.hidden;
  event.currentTarget.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
});
$("#clearInUseFilters").addEventListener("click", () => {
  ["#inUseColor", "#inUseMana", "#inUseType"].forEach(selector => { $(selector).value = ""; });
  renderInUseCards();
});
$("#inUseCardGrouping").value = state.inUseCardGrouping;
$("#inUseCardGrouping").addEventListener("change", event => {
  state.inUseCardGrouping = event.target.value === "name" ? "name" : "print";
  appStorage.setItem(KEYS.inUseCardGrouping, state.inUseCardGrouping);
  renderInUseCards();
});
$("#inUseCardList").addEventListener("click", event => {
  const button = event.target.closest("[data-open-deck]");
  if (button) openDeck(button.dataset.openDeck);
});
$("#deckInUseOnly").checked = state.deckInUseOnly;
$("#deckInUseOnly").addEventListener("change", event => {
  state.deckInUseOnly = event.target.checked;
  appStorage.setItem(KEYS.deckInUseOnly, state.deckInUseOnly ? "1" : "");
  renderDecks();
});
$("#deckBrokenOnly").checked = state.deckBrokenOnly;
$("#deckBrokenOnly").addEventListener("change", event => {
  state.deckBrokenOnly = event.target.checked;
  appStorage.setItem(KEYS.deckBrokenOnly, state.deckBrokenOnly ? "1" : "");
  renderDecks();
});
function setDeckStatusChoice(status) {
  document.querySelectorAll('input[name="deckStatus"]').forEach(input => { input.checked = input.value === status; });
}
// A deck's state is one of なし, 使用中 and 型崩れ. Changing it is not an edit of the cards, so 更新日 stays as it was.
// Leaving 型崩れ means the deck is whole again (or taken apart), so everything taken out goes back.
document.querySelectorAll('input[name="deckStatus"]').forEach(input => input.addEventListener("change", event => {
  const deck = state.editingDeck;
  if (!deck || !event.target.checked) return;
  const status = event.target.value;
  const lent = deckLentTotal(deck);
  if (status !== "broken" && deckStatus(deck) === "broken" && lent && !confirm(`一時的に抜いている${lent}枚をデッキに戻し、型崩れを解除しますか？`)) {
    setDeckStatusChoice("broken");
    return;
  }
  deck.inUse = status === "inUse";
  deck.broken = status === "broken";
  if (!deck.broken) delete deck.lent;
  $("#deckBrokenNote").hidden = !deck.broken;
  const saved = state.decks.find(item => item.id === deck.id);
  if (saved) {
    saved.inUse = deck.inUse;
    saved.broken = deck.broken;
    if (deck.broken) saved.lent = structuredClone(deck.lent || {}); else delete saved.lent;
    persist(["decks"]);
  }
  renderDeckEditor();
  renderDecks();
}));
$("#deckEntryLentRows").addEventListener("click", event => {
  const button = event.target.closest("[data-lent-section]");
  if (!button) return;
  const entry = deckEntryForCurrentCardSection(button.dataset.lentSection);
  setDeckEntryLent(button.dataset.lentSection, deckLentQuantity(state.editingDeck, entry) + Number(button.dataset.lentStep));
});
els.deckFormatFilter.addEventListener("change", () => {
  state.deckFormatFilter = els.deckFormatFilter.value;
  appStorage.setItem(KEYS.deckFormatFilter, state.deckFormatFilter);
  renderDecks();
});
els.backgroundColorChoices?.querySelectorAll("[data-background-theme]").forEach(button => button.addEventListener("click", () => {
  applyBackgroundTheme(button.dataset.backgroundTheme, { persist: true });
  els.backgroundColorChoices.open = false;
  els.backgroundColorChoices.querySelector("summary").focus();
}));
els.backgroundColorChoices?.addEventListener("keydown", event => {
  if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); els.backgroundColorChoices.open = false; els.backgroundColorChoices.querySelector("summary").focus(); }
});
els.openDeckOwnedAdd.addEventListener("click", openDeckOwnedAddDialog);
$("#moreDeckOwnedCards").addEventListener("click", () => { deckOwnedRenderLimit += 50; renderDeckOwnedAddDialog(); });
els.openDeckSearchAdd.addEventListener("click", openDeckSearchAddDialog);
els.deckSearchAddDialog.addEventListener("close", resetDeckSearchAddForm);
els.reorderDeckCards?.addEventListener("click", () => setDeckReorderMode(!deckReorderMode));
for (const input of [els.deckName, els.deckMemo]) {
  input.addEventListener("compositionstart", () => { deckTextComposing = true; clearTimeout(deckTextSaveTimer); });
  input.addEventListener("compositionend", () => { deckTextComposing = false; scheduleDeckTextSave(); });
  input.addEventListener("input", scheduleDeckTextSave);
  input.addEventListener("blur", () => { deckTextComposing = false; flushDeckTextSave(); });
}
els.deckDialog.addEventListener("close", () => {
  flushDeckTextSave();
  if (deckTextListDirty) { renderDecks(); deckTextListDirty = false; }
});
window.addEventListener("pagehide", flushDeckTextSave);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushDeckTextSave(); });
els.deckFormat.addEventListener("change", () => { renderDeckEditor(); autoSaveEditingDeck(); renderDeckMergeChoices(); });
els.deckCardFilter.addEventListener("input", renderDeckEditor);
els.openDeckOwnedAdvanced.addEventListener("click", () => {
  const nextOpen = els.deckOwnedAdvancedPanel.hidden;
  els.deckOwnedAdvancedPanel.hidden = !nextOpen;
  els.openDeckOwnedAdvanced.setAttribute("aria-expanded", nextOpen ? "true" : "false");
});
els.deckSection.addEventListener("change", renderDeckEditor);
document.querySelectorAll("[data-deck-section-target]").forEach(button => button.addEventListener("click", () => {
  els.deckSection.value = button.dataset.deckSectionTarget;
  renderDeckEditor();
}));
[els.deckOwnedColor, els.deckOwnedMana, els.deckOwnedType, els.deckOwnedFavoriteGroup].filter(Boolean).forEach(filter => filter.addEventListener("change", renderDeckEditor));
els.deckOwnedFavoritesOnly?.addEventListener("change", renderDeckEditor);
els.clearDeckOwnedFilters.addEventListener("click", () => {
  els.deckCardFilter.value = ""; els.deckOwnedColor.value = ""; els.deckOwnedMana.value = ""; els.deckOwnedType.value = ""; if (els.deckOwnedFavoriteGroup) els.deckOwnedFavoriteGroup.value = ""; if (els.deckOwnedFavoritesOnly) els.deckOwnedFavoritesOnly.checked = false; renderDeckEditor();
});
els.deckGlobalSearchButton.addEventListener("click", searchDeckCards);
els.deckGlobalSearch.addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); searchDeckCards(); } });
els.deckSearchSet.addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); searchDeckCards(); } });
els.deckSearchSetIncludeExtras?.addEventListener("change", renderSetSelects);
els.clearDeckSearchFilters.addEventListener("click", resetDeckSearchAddForm);
els.decrementDeckEntry.addEventListener("click", () => setDeckEntryQuantity(Number(els.deckEntryQuantity.value || 1) - 1));
els.incrementDeckEntry.addEventListener("click", () => setDeckEntryQuantity(Number(els.deckEntryQuantity.value || 1) + 1));
els.decrementMainDeckEntry.addEventListener("click", () => adjustDeckEntrySectionQuantity("main", -1));
els.incrementMainDeckEntry.addEventListener("click", () => adjustDeckEntrySectionQuantity("main", 1));
els.mainDeckEntryQuantity.addEventListener("change", () => setDeckEntrySectionQuantity("main", els.mainDeckEntryQuantity.value));
els.decrementSideDeckEntry.addEventListener("click", () => adjustDeckEntrySectionQuantity("side", -1));
els.incrementSideDeckEntry.addEventListener("click", () => adjustDeckEntrySectionQuantity("side", 1));
els.sideDeckEntryQuantity.addEventListener("change", () => setDeckEntrySectionQuantity("side", els.sideDeckEntryQuantity.value));
els.decrementMaybeDeckEntry.addEventListener("click", () => adjustDeckEntrySectionQuantity("maybe", -1));
els.incrementMaybeDeckEntry.addEventListener("click", () => adjustDeckEntrySectionQuantity("maybe", 1));
els.maybeDeckEntryQuantity.addEventListener("change", () => setDeckEntrySectionQuantity("maybe", els.maybeDeckEntryQuantity.value));
els.decrementCommanderDeckEntry.addEventListener("click", () => adjustDeckEntrySectionQuantity("commander", -1));
els.incrementCommanderDeckEntry.addEventListener("click", () => adjustDeckEntrySectionQuantity("commander", 1));
els.commanderDeckEntryQuantity.addEventListener("change", () => setDeckEntrySectionQuantity("commander", els.commanderDeckEntryQuantity.value));
els.moveDeckEntryUp.addEventListener("click", () => moveCurrentDeckEntry(-1));
els.moveDeckEntryDown.addEventListener("click", () => moveCurrentDeckEntry(1));
els.deckEntryQuantity.addEventListener("change", () => setDeckEntryQuantity(els.deckEntryQuantity.value));
els.deckEntrySection.addEventListener("change", () => moveDeckEntrySection(els.deckEntrySection.value));
els.openDeckEntryVariants?.addEventListener("click", openDeckEntryVariantDialog);
els.deckEntryVariantFilter?.addEventListener("change", loadDeckEntryVariants);
els.deckEntryVariantDialog.addEventListener("close", () => { if (els.deckEntryVariantDialog.open) return; ++deckVariantRequestId; els.deckEntryVariants.replaceChildren(); });
$("#deckVariantUseDialog").addEventListener("close", () => { deckVariantChoice = null; });
$("#deckVariantKeep").addEventListener("click", () => finishDeckVariantChoice("keep"));
$("#deckVariantAll").addEventListener("click", () => finishDeckVariantChoice("all"));
$("#deckVariantSomeRun").addEventListener("click", () => finishDeckVariantChoice("some"));
$("#closeDeckVariantUse").addEventListener("click", () => $("#deckVariantUseDialog").close());
$("#deckEntryFinish").addEventListener("change", event => chooseDeckLook("finish", event.target.value));
$("#deckEntryCondition").addEventListener("change", event => chooseDeckLook("condition", event.target.value));
// Closed without an answer, the selects go back to what the copies are.
$("#deckLookUseDialog").addEventListener("close", () => { deckLookChoice = null; if (state.editingDeckEntry) renderDeckEntryLook(deckEntryCurrentCard()); });
$("#deckLookAll").addEventListener("click", () => finishDeckLookChoice("all"));
$("#deckLookSomeRun").addEventListener("click", () => finishDeckLookChoice("some"));
$("#deckLookAddRun").addEventListener("click", () => finishDeckLookChoice("add"));
$("#closeDeckLookUse").addEventListener("click", () => $("#deckLookUseDialog").close());
$("#deckVariantBackToEntry").addEventListener("click", () => els.deckEntryVariantDialog.close());
$("#closeDeckVariantAndEntry").addEventListener("click", () => { els.deckEntryVariantDialog.close(); els.deckEntryDialog.close(); });
$("#deckEntryOwnedVariantList").addEventListener("click", event => {
  const lot = state.collection.find(item => item.id === event.target.closest("[data-owned-variant]")?.dataset.ownedVariant);
  if (lot) chooseDeckEntryVariant(lot, lot.id);
});
els.addDeckEntryToCollection?.addEventListener("click", addCurrentDeckEntryToCollection);
$("#removeDeckEntryFromCollection").addEventListener("click", removeCurrentDeckEntryFromCollection);
$("#deckEntryRemoveChoices").addEventListener("click", event => {
  const button = event.target.closest("[data-remove-lot]");
  if (button) removeOwnedCopyFromDeckEntry(button.dataset.removeLot);
});
els.removeDeckEntry.addEventListener("click", removeCurrentDeckEntry);
$("#closeDeckGroups").addEventListener("click", closeDeckGroups);
els.deckEntryDialog.querySelector(".dialog-close")?.addEventListener("click", event => {
  event.preventDefault();
  state.editingDeckEntry = null;
  els.deckEntryDialog.close();
});
els.deckEntryDialog.addEventListener("close", () => {
  flushDeckTextSave();
  state.editingDeckEntry = null;
  removedOwnedCopy = null;
  hideInlineStatus($("#deckEntryRemoveStatus"));
  if (state.editingDeck && els.deckDialog.open) renderDeckEditor();
});
$("#saveDeckButton").addEventListener("click", saveDeck);
$("#deckMergeSource").addEventListener("change", previewDeckMerge);
$("#mergeDeckButton").addEventListener("click", mergeExistingDeck);
$("#undoDeckMerge").addEventListener("click", undoDeckMerge);
$("#saveNewDeckVersion").addEventListener("click", saveNewDeckVersion);
$("#deckVersionSelect").addEventListener("change", event => switchDeckVersion(Number(event.target.value)));
els.duplicateDeckButton.addEventListener("click", duplicateDeck);
els.deleteDeckButton.addEventListener("click", deleteDeck);
$("#exportButton").addEventListener("click", exportBackup);
els.saveFxButton.addEventListener("click", saveExchangeRate);
els.refreshWisdomGuildPrices?.addEventListener("click", refreshWisdomGuildPrices);
els.saveCardTraderToken?.addEventListener("click", saveCardTraderToken);
els.refreshCardTraderPrices?.addEventListener("click", refreshCardTraderPrices);
els.clearCardTraderToken?.addEventListener("click", clearCardTraderToken);
els.cardTraderPriceLanguageMode?.addEventListener("change", saveCardTraderPriceLanguageMode);
els.cardTraderToken?.addEventListener("focus", () => {
  if (els.cardTraderToken.value === "********") els.cardTraderToken.value = "";
});
els.cardTraderToken?.addEventListener("blur", updateCardTraderSettingsUi);
els.importInput.addEventListener("change", () => els.importInput.files[0] && importBackup(els.importInput.files[0]));
$("#clearButton").addEventListener("click", async () => {
  if (!confirm("所持カード・デッキ・購入予定・お気に入りグループ・自分の予定・スキャンの仮リストをすべて削除しますか？")) return;
  // Everything the backup holds is cleared together, including the scanner's list and the last-backup date.
  await appStorage.writeBatch([[KEYS.collection, "[]"], [KEYS.decks, "[]"], [KEYS.purchases, "[]"], [KEYS.priceCache, "{}"], [KEYS.favoriteGroups, "[]"], [KEYS.myEvents, "[]"], [SCANNER_DRAFTS_KEY, null], [KEYS.backupMeta, null]], { force: true });
  appStorage.removeLegacy([KEYS.collection, KEYS.decks, KEYS.purchases, KEYS.priceCache, KEYS.favoriteGroups, KEYS.backupMeta]);
  window.mtgScannerHost?.release?.();
  state.collection = []; state.decks = []; state.purchases = []; state.priceCache = {}; state.favoriteGroups = []; state.myEvents = []; state.backupMeta = { lastExportedAt: 0 };
  normalizeFavoriteGroups(); renderFavoriteGroupOptions();
  renderPurchases(); renderCollection(); renderDecks(); renderBackupSummary(); showToast("すべて削除しました");
});

window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); state.installPrompt = event; els.installButton.hidden = false; });
els.installButton.addEventListener("click", async () => { if (!state.installPrompt) return; state.installPrompt.prompt(); await state.installPrompt.userChoice; state.installPrompt = null; els.installButton.hidden = true; });
window.addEventListener("appinstalled", () => { els.installButton.hidden = true; showToast("アプリをインストールしました"); });
window.addEventListener("online", () => { els.searchStatus.textContent = "オンライン：カードを検索できます"; refreshExchangeRate(); hydrateCollectionMetadata(); hydrateSetOptions(); });
window.addEventListener("offline", () => { els.searchStatus.textContent = "オフライン：保存済みデータは利用できます"; });

async function registerAppServiceWorker() {
  try {
    let reloadedForUpdate = false;
    navigator.serviceWorker.addEventListener("controllerchange", async () => {
      if (reloadedForUpdate) return;
      const key = `mtg-pocket.swReloaded.${APP_VERSION}`;
      if (sessionStorage.getItem(key)) return;
      reloadedForUpdate = true;
      sessionStorage.setItem(key, "1");
      try { await appStorage.flush(); location.reload(); } catch { /* Keep the save failure visible. */ }
    });
    const registration = await navigator.serviceWorker.register(`./sw.js?v=${encodeURIComponent(APP_VERSION)}`);
    await registration.update();
    if (registration.waiting) registration.waiting.postMessage({ type: "SKIP_WAITING" });
  } catch (error) {
    console.warn("Service Worker update failed", error);
  }
}
if ("serviceWorker" in navigator) {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", registerAppServiceWorker, { once: true });
  else registerAppServiceWorker();
}
if (normalizeCollectionConditions()) persist();
// The long-running diagnostics were removed in v411; drop the log they may have left on the device.
try { indexedDB.deleteDatabase("mtg-pocket-diagnostics-v1"); } catch {}
resetCollectionRenderLimit(); renderSetSelects(); renderCollection(); renderDecks(); renderBackupSummary(); updateWisdomGuildSettingsUi(); updateCardTraderSettingsUi(); refreshExchangeRate(); hydrateCollectionMetadata(); hydrateSetOptions();

$("#collectionPageSize").value = state.collectionPageSize;
$("#collectionPageSize").addEventListener("change", event => {
  state.collectionPageSize = event.target.value;
  appStorage.setItem("mtg-pocket.collectionPageSize", state.collectionPageSize);
  resetCollectionRenderLimit(); renderCollection();
});
$("#collectionSortMenu").addEventListener("change", event => { if (event.target.value) applyCollectionSort(event.target.value); event.target.value = ""; });
$("#openDeckSort").addEventListener("click", () => { fillDeckSortSelects(deckSortKeysOf(state.deckSortKeys)); $("#deckSortKeepLands").checked = state.deckSortKeepLands; $("#deckSortDialog").showModal(); });
$("#startDeckReorder").addEventListener("click", () => setDeckReorderMode(true));
$("#closeDeckSort").addEventListener("click", () => $("#deckSortDialog").close());
$("#runDeckSort").addEventListener("click", applyDeckSort);
deckSortSelects().forEach(select => select.addEventListener("change", () => changeDeckSortKey(select)));
$("#openCollectionGroupManager").addEventListener("click", openFavoriteGroupManager);
$("#openSettingsGroupManager").addEventListener("click", openFavoriteGroupManager);

// Keep the page still until the last stacked dialog is closed.
// Watching only `open` avoids work during typing, rendering and scrolling.
(() => {
  let savedPosition = null;
  const root = document.documentElement;
  function updateDialogScrollLock() {
    const hasDialog = !!document.querySelector("dialog[open]");
    if (hasDialog && !savedPosition) {
      savedPosition = { x: window.scrollX, y: window.scrollY };
      root.style.setProperty("--dialog-page-top", `${-savedPosition.y}px`);
      root.classList.add("dialog-scroll-locked");
    } else if (!hasDialog && savedPosition) {
      const position = savedPosition;
      savedPosition = null;
      root.classList.remove("dialog-scroll-locked");
      root.style.removeProperty("--dialog-page-top");
      window.scrollTo({ left: position.x, top: position.y, behavior: "instant" });
    }
  }
  const observer = new MutationObserver(updateDialogScrollLock);
  document.querySelectorAll("dialog").forEach(dialog => {
    observer.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  });
  updateDialogScrollLock();
})();

// 一人回し (solo play): goldfishing a deck on its own. The game lives only in memory: nothing is saved, and the deck
// and collection are never changed. Reopening the same deck resumes the game until 新しいゲーム or another deck.
// The pure game functions (soloNewGame to soloNextTurn) take the game object and change it in place.
const SOLO_HAND_SIZE = 7;
const SOLO_UNDO_LIMIT = 60;
const SOLO_ZONE_LABELS = { library: "ライブラリー", hand: "手札", battlefield: "戦場", graveyard: "墓地", exile: "追放", command: "統率領域" };
function soloShuffle(ids, random = Math.random) {
  const list = [...ids];
  for (let index = list.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [list[index], list[other]] = [list[other], list[index]];
  }
  return list;
}
// cards: [{ id, section: "main" | "commander", card, land }]. The library's first id is its top card.
function soloNewGame(cards, { life = 20, random = Math.random } = {}) {
  const game = {
    cards: Object.fromEntries(cards.map(item => [item.id, item])),
    zones: { library: soloShuffle(cards.filter(item => item.section === "main").map(item => item.id), random), hand: [], battlefield: [], graveyard: [], exile: [], command: cards.filter(item => item.section === "commander").map(item => item.id) },
    tapped: {}, counters: {}, turn: 1, life, startingLife: life, mulligans: 0, phase: "mulligan", bottomPicks: [],
  };
  soloDraw(game, SOLO_HAND_SIZE);
  return game;
}
function soloDraw(game, count = 1) {
  const drawn = game.zones.library.splice(0, count);
  game.zones.hand.push(...drawn);
  return drawn.length;
}
function soloZoneOf(game, id) {
  return Object.keys(game.zones).find(zone => game.zones[zone].includes(id)) || "";
}
// Moves a card to a zone: the library's top or bottom, or the end of any other zone. Leaving the battlefield
// clears its tapped state and counters.
function soloMove(game, id, to, position = "top") {
  const from = soloZoneOf(game, id);
  if (!from || !game.zones[to]) return false;
  game.zones[from] = game.zones[from].filter(item => item !== id);
  if (to === "library" && position === "top") game.zones.library.unshift(id);
  else game.zones[to].push(id);
  if (to !== "battlefield") { delete game.tapped[id]; delete game.counters[id]; }
  game.bottomPicks = game.bottomPicks.filter(item => item !== id);
  return true;
}
// London mulligan: the hand goes back, the library is shuffled and 7 are drawn; on keeping, one card per mulligan
// goes to the bottom.
function soloMulligan(game, random = Math.random) {
  game.zones.library = soloShuffle([...game.zones.library, ...game.zones.hand], random);
  game.zones.hand = [];
  game.mulligans += 1;
  game.bottomPicks = [];
  soloDraw(game, SOLO_HAND_SIZE);
}
function soloKeep(game) {
  const needed = Math.min(game.mulligans, game.zones.hand.length);
  game.phase = needed ? "bottom" : "play";
  game.bottomPicks = [];
}
function soloToggleBottomPick(game, id) {
  if (game.bottomPicks.includes(id)) game.bottomPicks = game.bottomPicks.filter(item => item !== id);
  else if (game.bottomPicks.length < Math.min(game.mulligans, game.zones.hand.length)) game.bottomPicks.push(id);
}
function soloConfirmBottom(game) {
  if (game.bottomPicks.length !== Math.min(game.mulligans, game.zones.hand.length)) return false;
  for (const id of game.bottomPicks) soloMove(game, id, "library", "bottom");
  game.bottomPicks = [];
  game.phase = "play";
  return true;
}
function soloNextTurn(game) {
  game.tapped = {};
  game.turn += 1;
  return soloDraw(game, 1);
}
function soloIsLand(card) {
  const type = String(card?.typeLine || card?.type_line || "").split(" // ")[0];
  return /\bLand\b|土地/.test(type);
}

// The deck screen's cards (the version shown, copies dealt out of the owned lots as the deck screen shows them).
// Side and candidate cards stay out; 型崩れ lent copies are played too.
function soloCardsForDeck(deck) {
  const entries = (deck?.entries || []).filter(entry => ["main", "commander"].includes(entry.section) && Number(entry.quantity || 0) > 0);
  const parts = deckEntryDisplayParts(entries, "split");
  const cards = [];
  for (const entry of entries) {
    for (const part of parts.get(`${entry.section}\n${entry.cardId}`) || [{ card: cardForDeckEntry(entry), quantity: Number(entry.quantity || 0) }]) {
      if (!part.card) continue;
      for (let copy = 0; copy < part.quantity; copy++) cards.push({ id: `c${cards.length + 1}`, section: entry.section, card: part.card, land: soloIsLand(part.card) });
    }
  }
  return cards;
}

const solo = { game: null, deckId: "", deckName: "", undo: [], sheetId: "", libraryMode: "", libraryCount: 3 };
function soloSnapshot(game) {
  const { cards, ...rest } = game;
  return JSON.stringify(rest);
}
function soloAct(change) {
  if (!solo.game) return;
  solo.undo.push(soloSnapshot(solo.game));
  if (solo.undo.length > SOLO_UNDO_LIMIT) solo.undo.shift();
  change(solo.game);
  renderSoloPlay();
}
function soloUndo() {
  const saved = solo.undo.pop();
  if (!saved || !solo.game) return;
  solo.game = { ...JSON.parse(saved), cards: solo.game.cards };
  $("#soloCardSheet").open && $("#soloCardSheet").close();
  renderSoloPlay();
}
function startSoloGame() {
  const deck = state.editingDeck;
  const cards = soloCardsForDeck(deck);
  solo.game = soloNewGame(cards, { life: isCommanderDeck(deck) ? 40 : 20 });
  solo.deckId = deck.id;
  solo.deckName = els.deckName.value.trim() || deck.name || "名称未設定のデッキ";
  solo.undo = [];
}
function openSoloPlay() {
  if (!state.editingDeck) return;
  const main = (state.editingDeck.entries || []).filter(entry => entry.section === "main").reduce((sum, entry) => sum + Number(entry.quantity || 0), 0);
  if (!main) { showToast("メインにカードを入れてから一人回しを始めてください"); return; }
  if (!solo.game || solo.deckId !== state.editingDeck.id) startSoloGame();
  renderSoloPlay();
  $("#soloPlayDialog").showModal();
  $("#soloPlayDialog .solo-play").scrollTop = 0;
}

function soloCardImage(item, eager = false) {
  const card = item.card;
  return `<img ${localizedImageAttrs(card)} src="${esc(card.image || imageOf(card) || "")}" alt=""${eager ? "" : ` loading="lazy"`} decoding="async" draggable="false">`;
}
function soloCardButton(id, zone) {
  const game = solo.game, item = game.cards[id];
  const tapped = zone === "battlefield" && game.tapped[id];
  const counters = zone === "battlefield" ? Number(game.counters[id] || 0) : 0;
  const picked = game.phase === "bottom" && zone === "hand" && game.bottomPicks.includes(id);
  const name = nameOf(item.card);
  return `<button type="button" class="solo-card${tapped ? " solo-tapped" : ""}${picked ? " solo-picked" : ""}" data-solo-card="${esc(id)}" data-solo-zone="${esc(zone)}" aria-label="${esc(`${name}${tapped ? "（タップ）" : ""}${counters ? `、カウンター${counters}` : ""}`)}">${soloCardImage(item)}${counters ? `<b class="solo-counter">${counters > 0 ? "+" : ""}${counters}</b>` : ""}${picked ? '<b class="solo-pick-mark">下へ</b>' : ""}</button>`;
}
function soloZoneHtml(title, ids, zone, empty, open = true) {
  const body = ids.length ? `<div class="solo-zone-cards">${ids.map(id => soloCardButton(id, zone)).join("")}</div>` : `<p class="solo-zone-empty">${esc(empty)}</p>`;
  return `<details class="solo-zone solo-zone-${zone}"${open ? " open" : ""}><summary><span>${esc(title)}</span><b>${ids.length}</b></summary>${body}</details>`;
}
function renderSoloPlay() {
  const game = solo.game;
  if (!game) return;
  const zones = game.zones;
  $("#soloDeckName").textContent = solo.deckName;
  $("#soloTurn").textContent = `ターン ${game.turn}・ライブラリー ${zones.library.length}枚${game.mulligans ? `・マリガン ${game.mulligans}回` : ""}`;
  $("#soloLife").textContent = game.life;
  $("#soloUndo").disabled = !solo.undo.length;
  const playing = game.phase === "play";
  $("#soloDraw").disabled = !playing || !zones.library.length;
  $("#soloNextTurn").disabled = !playing;
  const needed = Math.min(game.mulligans, zones.hand.length);
  const banner = $("#soloMulligan");
  banner.hidden = playing;
  if (game.phase === "mulligan") banner.innerHTML = `<p>${game.mulligans ? `マリガン ${game.mulligans}回目の手札です。` : "初手です。"}キープしますか？</p><div><button type="button" data-solo-mulligan="keep">キープ</button><button type="button" class="ghost" data-solo-mulligan="again">マリガン</button></div>`;
  if (game.phase === "bottom") banner.innerHTML = `<p>ライブラリーの下に置くカードを手札から${needed}枚選んでください（${game.bottomPicks.length} / ${needed}）</p><div><button type="button" data-solo-mulligan="bottom"${game.bottomPicks.length === needed ? "" : " disabled"}>決定</button></div>`;
  const others = zones.battlefield.filter(id => !game.cards[id].land), lands = zones.battlefield.filter(id => game.cards[id].land);
  $("#soloZones").innerHTML = [
    zones.command.length || Object.values(game.cards).some(item => item.section === "commander") ? soloZoneHtml("統率領域", zones.command, "command", "統率者は統率領域の外にいます") : "",
    soloZoneHtml("戦場", others, "battlefield", "手札のカードをタップして「戦場に出す」を選ぶと、ここに出ます"),
    soloZoneHtml("戦場（土地）", lands, "battlefield", "土地はここに並びます"),
    soloZoneHtml("手札", zones.hand, "hand", "手札はありません"),
    soloZoneHtml("墓地", zones.graveyard, "graveyard", "墓地にカードはありません", zones.graveyard.length > 0),
    soloZoneHtml("追放", zones.exile, "exile", "追放されたカードはありません", zones.exile.length > 0),
  ].join("");
  if ($("#soloLibraryDialog").open) renderSoloLibrary();
}

// The card sheet: what can be done with one card, by the zone it is in.
function soloSheetActions(zone, item) {
  const moves = [["hand", "手札へ"], ["battlefield", "戦場に出す"], ["graveyard", "墓地へ"], ["exile", "追放へ"], ["library-top", "ライブラリーの上へ"], ["library-bottom", "ライブラリーの下へ"]];
  if (item.section === "commander") moves.push(["command", "統率領域へ"]);
  return moves.filter(([to]) => to !== zone);
}
function openSoloCardSheet(id) {
  const game = solo.game, item = game.cards[id], zone = soloZoneOf(game, id);
  if (!item || !zone) return;
  if (game.phase === "bottom" && zone === "hand") { soloAct(g => soloToggleBottomPick(g, id)); return; }
  solo.sheetId = id;
  const counters = Number(game.counters[id] || 0);
  const tapButton = zone === "battlefield" ? `<button type="button" data-solo-do="tap">${game.tapped[id] ? "アンタップする" : "タップする"}</button>` : "";
  const counterRow = zone === "battlefield" ? `<div class="solo-counter-row"><span>カウンター</span><button type="button" class="ghost" data-solo-do="counter-minus" aria-label="カウンターを1つ減らす">−</button><output>${counters}</output><button type="button" class="ghost" data-solo-do="counter-plus" aria-label="カウンターを1つ増やす">＋</button></div>` : "";
  $("#soloCardSheetBody").innerHTML = `<div class="solo-sheet-card">${soloCardImage(item, true)}</div><p class="solo-sheet-title"><strong>${esc(nameOf(item.card))}</strong><small>${esc(SOLO_ZONE_LABELS[zone])}</small></p>${tapButton}${counterRow}<div class="solo-sheet-moves">${soloSheetActions(zone, item).map(([to, label]) => `<button type="button" class="ghost" data-solo-do="move:${to}">${esc(label)}</button>`).join("")}</div>`;
  if (!$("#soloCardSheet").open) $("#soloCardSheet").showModal();
}
function soloSheetDo(action) {
  const id = solo.sheetId;
  if (!solo.game || !id) return;
  if (action === "tap") soloAct(game => { if (game.tapped[id]) delete game.tapped[id]; else game.tapped[id] = true; });
  else if (action === "counter-plus" || action === "counter-minus") {
    soloAct(game => { const next = Number(game.counters[id] || 0) + (action === "counter-plus" ? 1 : -1); if (next) game.counters[id] = next; else delete game.counters[id]; });
    openSoloCardSheet(id);
    return;
  } else if (action.startsWith("move:")) {
    const to = action.slice(5);
    soloAct(game => to.startsWith("library") ? soloMove(game, id, "library", to === "library-top" ? "top" : "bottom") : soloMove(game, id, to));
  }
  $("#soloCardSheet").close();
}

// ライブラリー: look at the top cards (in order) or search the whole library (by name, shuffled when closed).
function renderSoloLibrary() {
  const game = solo.game;
  const library = game.zones.library;
  $("#soloLibraryCount").textContent = `残り ${library.length}枚`;
  const list = $("#soloLibraryCards");
  const note = $("#soloLibraryNote");
  if (solo.libraryMode === "top") {
    const ids = library.slice(0, solo.libraryCount);
    note.textContent = `上から${ids.length}枚（左が一番上）。タップすると手札・戦場・一番下などへ動かせます。`;
    list.innerHTML = ids.map(id => soloCardButton(id, "library")).join("") || '<p class="solo-zone-empty">ライブラリーにカードがありません</p>';
  } else if (solo.libraryMode === "search") {
    const ids = [...library].sort((a, b) => nameOf(game.cards[a].card).localeCompare(nameOf(game.cards[b].card), "ja"));
    note.textContent = "名前順に全部表示しています。閉じるとライブラリーをシャッフルします。";
    list.innerHTML = ids.map(id => soloCardButton(id, "library")).join("") || '<p class="solo-zone-empty">ライブラリーにカードがありません</p>';
  } else {
    note.textContent = "";
    list.innerHTML = "";
  }
}
function openSoloLibrary(mode = "") {
  solo.libraryMode = mode;
  renderSoloLibrary();
  if (!$("#soloLibraryDialog").open) $("#soloLibraryDialog").showModal();
}
function closeSoloLibrary() {
  if (solo.libraryMode === "search" && solo.game) { soloAct(game => { game.zones.library = soloShuffle(game.zones.library); }); showToast("ライブラリーをシャッフルしました"); }
  solo.libraryMode = "";
  $("#soloLibraryDialog").close();
}

$("#openSoloPlay")?.addEventListener("click", openSoloPlay);
$("#closeSoloPlay").addEventListener("click", () => $("#soloPlayDialog").close());
$("#soloUndo").addEventListener("click", soloUndo);
$("#soloDraw").addEventListener("click", () => soloAct(game => soloDraw(game, 1)));
$("#soloNextTurn").addEventListener("click", () => soloAct(game => soloNextTurn(game)));
$("#soloRestart").addEventListener("click", () => {
  if (!confirm("今のゲームを終えて、シャッフルからやり直しますか？")) return;
  startSoloGame();
  renderSoloPlay();
  $("#soloPlayDialog .solo-play").scrollTop = 0;
});
$("#soloOpenLibrary").addEventListener("click", () => openSoloLibrary(""));
document.querySelectorAll("[data-solo-life]").forEach(button => button.addEventListener("click", () => soloAct(game => { game.life += Number(button.dataset.soloLife); })));
$("#soloMulligan").addEventListener("click", event => {
  const action = event.target.closest("[data-solo-mulligan]")?.dataset.soloMulligan;
  if (action === "keep") soloAct(soloKeep);
  if (action === "again") soloAct(game => soloMulligan(game));
  if (action === "bottom") soloAct(soloConfirmBottom);
});
$("#soloZones").addEventListener("click", event => {
  const card = event.target.closest("[data-solo-card]");
  if (card) openSoloCardSheet(card.dataset.soloCard);
});
$("#soloLibraryCards").addEventListener("click", event => {
  const card = event.target.closest("[data-solo-card]");
  if (card) openSoloCardSheet(card.dataset.soloCard);
});
$("#soloCardSheet").addEventListener("click", event => {
  const action = event.target.closest("[data-solo-do]")?.dataset.soloDo;
  if (action) soloSheetDo(action);
  else if (event.target.closest("#closeSoloCardSheet")) $("#soloCardSheet").close();
});
$("#soloLookTop").addEventListener("click", () => { solo.libraryCount = Math.max(1, Number($("#soloLookCount").value) || 1); openSoloLibrary("top"); });
$("#soloSearchLibrary").addEventListener("click", () => openSoloLibrary("search"));
$("#soloShuffleLibrary").addEventListener("click", () => { soloAct(game => { game.zones.library = soloShuffle(game.zones.library); }); solo.libraryMode = ""; renderSoloLibrary(); showToast("ライブラリーをシャッフルしました"); });
$("#closeSoloLibrary").addEventListener("click", closeSoloLibrary);
$("#soloLibraryDialog").addEventListener("cancel", event => { event.preventDefault(); closeSoloLibrary(); });

$("#moreDeckSearchResults").addEventListener("click", () => { deckSearchRenderLimit += 50; renderDeckSearchAddDialog(); });
function setPrintKey(card) { return `${String(card.set || '').toLowerCase()}:${card.collector_number || card.collectorNumber || ''}`; }
function setOwnedCounts() {
  const counts = new Map();
  for (const card of state.collection) {
    const key = setPrintKey(card);
    counts.set(key, (counts.get(key) || 0) + Number(card.quantity || 0));
  }
  return counts;
}
function setCatalogLabel(set, sets = getAllKnownSets(), visited = new Set()) {
  const code = normalizeSetCode(set?.code);
  const direct = getSetJapaneseName(code);
  if (direct) return compactSetDisplayName(direct);
  if (visited.has(code)) return setPickerLabel(set);
  visited.add(code);
  const name = compactSetDisplayName(set?.name);
  const suffix = name.match(/\s+(Commander Tokens|Tokens|Promos?|Commander)$/i);
  if (suffix) {
    const baseName = normalizeSetPickerText(name.slice(0, -suffix[0].length));
    const base = sets.find(item => normalizeSetCode(item.code) !== code && normalizeSetPickerText(compactSetDisplayName(item.name)) === baseName);
    if (base) {
      const label = setCatalogLabel(base, sets, visited);
      if (/[\u3040-\u30ff\u3400-\u9fff]/.test(label)) {
        const translated = { 'commander tokens': '統率者 トークン', tokens: 'トークン', promo: 'プロモ', promos: 'プロモ', commander: '統率者' };
        return `${label} ${translated[suffix[1].toLowerCase()]}`;
      }
    }
  }
  return setPickerLabel(set);
}
function isPlayableSetCatalogEntry(set) {
  return !['memorabilia', 'minigame'].includes(set.set_type)
    && !/\b(Art Series|Art Cards|Front Cards|Substitute Cards|Helper Cards)\b/i.test(set.name || '');
}
function renderSetCatalog() {
  const query = normalizeCardName($('#setCatalogQuery').value).replace(/[ー・\s-]/g, '');
  const progress = setProgressBySet(state.collection, yenValueOf);
  const ownedIn = set => progress.get(set.code)?.numbers.size || 0;
  const percentIn = set => setCompletionPercent(ownedIn(set), Number(set.card_count || 0));
  const sort = $('#setCatalogSort').value;
  const knownSets = getAllKnownSets();
  const sets = knownSets.filter(isPlayableSetCatalogEntry).filter(set => normalizeCardName(`${set.name} ${setCatalogLabel(set, knownSets)} ${set.code}`).replace(/[ー・\s-]/g, "").includes(query))
    .sort((a,b) => (sort === 'progress' ? (percentIn(b) ?? (ownedIn(b) ? 0 : -1)) - (percentIn(a) ?? (ownedIn(a) ? 0 : -1)) : 0)
      || (sort === 'value' ? (progress.get(b.code)?.value || 0) - (progress.get(a.code)?.value || 0) : 0)
      || b.released_at.localeCompare(a.released_at) || a.name.localeCompare(b.name));
  $('#setCatalogStatus').textContent = `${sets.length}セット`;
  $('#setCatalogList').innerHTML = sets.map(set => {
    const owned = ownedIn(set), total = Number(set.card_count || 0), percent = percentIn(set), value = progress.get(set.code)?.value || 0;
    return `<button type="button" class="set-catalog-item" data-set-code="${esc(set.code)}"><span class="set-catalog-name"><strong>${esc(setCatalogLabel(set, knownSets))}</strong><small>${esc(set.code.toUpperCase())} · ${esc(set.released_at)}</small>${owned && percent != null ? `<span class="set-progress" role="img" aria-label="収集率 ${setCompletionLabel(percent)}"><i style="width:${percent.toFixed(1)}%"></i></span>` : ""}</span><span class="set-catalog-count">所持 ${owned}${total ? ` / ${total}` : ""}種 ›${owned ? `<small>${[setCompletionLabel(percent), value ? formatYen(value) : ""].filter(Boolean).join(" · ")}</small>` : ""}</span></button>`;
  }).join('');
}
async function openSetCollection(code) {
  const request = ++setBrowser.request;
  setBrowser.code = code; setBrowser.cards = []; setBrowser.limit = 50; setBrowser.loading = true;
  if (history.state?.overlay !== 'set') history.pushState({ mtgDepth: historyDepth() + 1, view: 'collection', overlay: 'set' }, '');
  $('#setCatalog').hidden = true; $('#setContents').hidden = false;
  const set = getAllKnownSets().find(item => item.code === code);
  $('#setContentsTitle').textContent = `${setCatalogLabel(set || { code })} (${code.toUpperCase()})`;
  $('#setContentsStatus').textContent = '収録カードを取得中…';
  $('#retrySetContents').hidden = true; $('#moreSetCards').hidden = true; $('#setCardGrid').replaceChildren();
  try {
    const lang = $('#setCardLanguage').value;
    let cards;
    if (lang === 'ja') {
      const result = await fetchCompleteSetCandidates(code, `set:${code} lang:ja`);
      if (!result.cards.length && result.error && result.error.status !== 404) throw new Error('取得に失敗しました。通信状態を確認してください。');
      cards = result.cards.filter(card => card.lang === 'ja');
    } else {
      const result = await fetchAllScryfallSearch(`set:${code} lang:en`, {unique:'prints',order:'set'});
      if (!result.ok && result.error?.status !== 404) throw new Error('取得に失敗しました。通信状態を確認してください。');
      cards = result.ok ? result.data.data : [];
    }
    if (request !== setBrowser.request) return;
    const unique = new Map();
    for (const card of cards) unique.set(setPrintKey(card),card);
    setBrowser.cards = applyJpIndexToCards([...unique.values()]).sort((a,b)=>String(a.collector_number).localeCompare(String(b.collector_number),undefined,{numeric:true}));
    setBrowser.loading = false; renderSetCards();
  } catch (error) {
    if (request !== setBrowser.request) return;
    setBrowser.loading = false; $('#setContentsStatus').textContent = readableErrorMessage(error, '取得に失敗しました。通信状態を確認してください。'); $('#retrySetContents').hidden = false;
  }
}
function setCardMatchesFilters(card, filters) {
  const normalized = {
    ...card,
    colors: card.colors ?? [...new Set((card.card_faces || []).flatMap(face => face.colors || []))],
    manaValue: card.cmc ?? card.manaValue ?? 0,
    typeLine: card.type_line || card.typeLine || (card.card_faces || []).map(face => face.type_line || "").join(" // ")
  };
  return collectionMatchesCardFilters(normalized, filters)
    && (!filters.rarity || card.rarity === filters.rarity);
}
function setValueText() {
  const value = setProgressBySet(state.collection, yenValueOf).get(setBrowser.code)?.value || 0;
  return value ? ` · 資産額 ${formatYen(value)}` : "";
}
function renderSetCards() {
  const owned = setOwnedCounts(), query = normalizeCardName($('#setCardQuery').value), filter = $('#setOwnershipFilter').value;
  const filters = {color: $('#setCardColor').value, mana: $('#setCardMana').value, type: $('#setCardType').value, rarity: $('#setCardRarity').value};
  const cards = setBrowser.cards.filter(card => setCardMatchesFilters(card, filters) && (!query || cardSearchNames(card).some(name=>normalizeCardName(name).includes(query))) && (!filter || (filter === 'owned' ? (owned.get(setPrintKey(card)) || 0)>0 : !(owned.get(setPrintKey(card)) || 0))));
  const collected = setBrowser.cards.filter(card => (owned.get(setPrintKey(card)) || 0)>0).length;
  $('#setContentsStatus').textContent = setBrowser.cards.length ? `収録 ${setBrowser.cards.length}種 · 所持 ${collected}種（${setCompletionLabel(setCompletionPercent(collected, setBrowser.cards.length))}）${setValueText()} · 該当 ${cards.length}種（所持枚数は全言語・状態・仕様の合計）` : '選択した言語の収録カードが見つかりませんでした。';
  setBrowser.visible = cards.slice(0,setBrowser.limit);
  $('#setCardGrid').innerHTML = setBrowser.visible.map((card,index)=>`<button type="button" class="set-card" data-set-card="${index}" aria-label="${esc(nameOf(card))} #${esc(card.collector_number)}"><span class="set-card-image"><img ${localizedImageAttrs(card)} src="${esc(imageOf(card))}" alt="${esc(nameOf(card))}" loading="lazy" decoding="async"><b>所持 ${owned.get(setPrintKey(card)) || 0}</b></span><span>#${esc(card.collector_number)} ${esc(nameOf(card))}</span></button>`).join('');
  $('#moreSetCards').hidden = cards.length <= setBrowser.limit;
  $('#moreSetCards').textContent = `さらに50件表示（${setBrowser.visible.length} / ${cards.length}件）`;
}
document.querySelectorAll('[data-collection-mode]').forEach(button=>button.addEventListener('click',()=>{
  const sets = button.dataset.collectionMode === 'sets';
  $('#individualCollection').hidden = sets; $('#setCollection').hidden = !sets;
  // Leaving the set browser while a set is open also leaves its history entry, so the next back is not a no-op.
  if (!sets && history.state?.overlay === 'set') history.back();
  document.querySelectorAll('[data-collection-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b === button)));
  if (sets) {renderSetCatalog(); if(setBrowser.code && !setBrowser.loading)renderSetCards();}
}));
$('#setCatalogQuery').addEventListener('input',renderSetCatalog);
$('#setCatalogSort').addEventListener('change',renderSetCatalog);
$('#setCatalogList').addEventListener('click',event=>{const button=event.target.closest('[data-set-code]');if(button){$('#setFilterPanel').open=false;for (const id of ['setCardQuery','setOwnershipFilter','setCardColor','setCardMana','setCardType','setCardRarity']) $('#'+id).value='';openSetCollection(button.dataset.setCode)}});
function closeSetContents(){++setBrowser.request;setBrowser.loading=false;setBrowser.code='';setBrowser.cards=[];$('#setContents').hidden=true;$('#setCatalog').hidden=false;renderSetCatalog();}
$('#backToSetCatalog').addEventListener('click',()=>{if(history.state?.overlay==='set')history.back();else closeSetContents();});
$('#setCardLanguage').addEventListener('change',()=>{if(setBrowser.code)openSetCollection(setBrowser.code)});
$('#retrySetContents').addEventListener('click',()=>{if(setBrowser.code)openSetCollection(setBrowser.code)});
$('#clearSetFilters').addEventListener('click',()=>{for (const id of ['setCardQuery','setOwnershipFilter','setCardColor','setCardMana','setCardType','setCardRarity']) $('#'+id).value='';setBrowser.limit=50;if(!setBrowser.loading)renderSetCards();});
for (const id of ['setCardQuery','setOwnershipFilter','setCardColor','setCardMana','setCardType','setCardRarity']) $('#'+id).addEventListener(id==='setCardQuery'?'input':'change',()=>{setBrowser.limit=50;if(!setBrowser.loading)renderSetCards()});
$('#moreSetCards').addEventListener('click',()=>{setBrowser.limit+=50;renderSetCards()});
$('#setCardGrid').addEventListener('click',event=>{const button=event.target.closest('[data-set-card]');if(button){const card=setBrowser.visible[Number(button.dataset.setCard)];if(card)openCardDialog(card,'set',ownedCardForVariant(card)?.id || null)}});


// BEGIN SCANNER TRIAL BRIDGE
// Receives a user-selected candidate; never changes collection data automatically.
(async () => {
  const url = new URL(location.href);
  const id = url.searchParams.get('scannerCard');
  if (!id) return;
  els.cardDialog.addEventListener('close', () => {
    const current = new URL(location.href);
    current.searchParams.delete('scannerCard');
    history.replaceState(null, '', current);
  }, { once: true });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return;
  try {
    els.searchStatus.textContent = 'スキャン候補を読み込み中…';
    const response = await fetch(`https://api.scryfall.com/cards/${encodeURIComponent(id)}`);
    if (!response.ok) throw new Error();
    const card = await response.json();
    await openCardDialog(card, 'scanner');
    els.searchStatus.textContent = 'スキャン候補です。版・言語・仕様と所持枚数を確認し、「所持枚数を保存」を押してください。';
  } catch {
    els.searchStatus.textContent = 'スキャン候補を読み込めませんでした。カード名で検索するか、スキャナーから再度選んでください。';
  }
})();
$("#setDeckCover").addEventListener("click", () => setDeckCover());
$("#clearDeckCover").addEventListener("click", () => setDeckCover(true));
$("#setDeckGroupFront").addEventListener("click", setDeckGroupFront);
$("#openCopyDeckCard").addEventListener("click", openCopyDeckCard);
$("#copyDeckTarget").addEventListener("change", updateCopyDeckTarget);
$("#copyDeckFormat").addEventListener("change", renderCopyDeckTargets);
$("#confirmCopyDeckCard").addEventListener("click", confirmCopyDeckCard);
$("#deckCompareTarget").addEventListener("change", renderDeckComparison);
window.MtgCardImages?.observe(document);
// END SCANNER TRIAL BRIDGE
warnUnreadableData();
// Names shown in Japanese can come from the MTGJSON index, finished after the first screen: show them once it is.
jpIndexReady.then(() => { renderCollection(); renderDecks(); renderPurchases(); if (deckTab === "inUse") renderInUseCards(); });
}
// Storage that never opened, or the app failing after it opened: the two get different messages.
startMtgApp().catch(error => window.mtgStorage.ready.then(() => (window.mtgStorage.showAppStartupError || window.mtgStorage.showStartupError)(error), () => window.mtgStorage.showStartupError()));
