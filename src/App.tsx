import { useState, useEffect, useRef, useCallback } from "react";

const PRODUCT_SCHEMA = {
  product: {
    type: "ProductContext",
    doc: "Główny obiekt kontekstu produktu VTEX. Przekazywany do szablonu Jinjava jako zmienna 'product'. Zawiera wszystkie dane produktu: metadane, ceny, warianty, specyfikacje, kategorie, markę i kolekcje.",
    properties: {
      id: { type: "String", doc: "Unikalny identyfikator produktu w systemie VTEX." },
      name: { type: "String", doc: "Nazwa produktu (escapowana JSON)." },
      linkId: { type: "String", doc: "Przyjazny URL identyfikator produktu, używany do budowania linków (slug)." },
      refId: { type: "String", doc: "Referencyjny identyfikator produktu — kod wewnętrzny." },
      isVisible: { type: "Boolean", doc: "Czy produkt jest widoczny w sklepie." },
      isAvailable: { type: "Boolean", doc: "Czy którykolwiek wariant produktu jest dostępny (ma stock > 0)." },
      isActive: { type: "Boolean", doc: "Czy produkt jest aktywny w katalogu VTEX." },
      keyWords: { type: "String", doc: "Słowa kluczowe przypisane do produktu (SEO)." },
      description: { type: "String", doc: "Pełny opis produktu." },
      descriptionShort: { type: "String", doc: "Krótki opis produktu." },
      metaTagDescription: { type: "String", doc: "Opis meta tag (SEO) produktu." },
      releaseDate: { type: "String", doc: "Data premiery/wydania produktu." },
      price: { type: "Double", doc: "Cena pierwszego dostępnego wariantu (Price). Null jeśli brak dostępnych wariantów." },
      sellingPrice: { type: "Double", doc: "Cena sprzedaży pierwszego dostępnego wariantu (po rabatach). Null jeśli brak." },
      listPrice: { type: "Double", doc: "Cena katalogowa (listPrice) pierwszego dostępnego wariantu. Null jeśli brak." },
      category: {
        type: "Category",
        doc: "Kategoria produktu. Obiekt Category jest ładowany leniwie — dane z API VTEX pobierane są dopiero przy pierwszym dostępie do pól.",
        properties: {
          id: { type: "String", doc: "ID kategorii." },
          name: { type: "String", doc: "Nazwa kategorii." },
          fatherCategoryId: { type: "String", doc: "ID kategorii nadrzędnej (parent)." },
          title: { type: "String", doc: "Tytuł kategorii (może różnić się od name)." },
          description: { type: "String", doc: "Opis kategorii." },
          keywords: { type: "String", doc: "Słowa kluczowe kategorii." },
          isActive: { type: "Boolean", doc: "Czy kategoria jest aktywna." },
          globalCategoryId: { type: "Integer", doc: "Globalny identyfikator kategorii VTEX." },
          stockKeepingUnitSelectionMode: { type: "String", doc: "Tryb wyboru SKU w kategorii." },
          score: { type: "Integer", doc: "Score/priorytet kategorii." },
          linkId: { type: "String", doc: "Slug URL kategorii." },
          hasChildren: { type: "Boolean", doc: "Czy kategoria posiada podkategorie." },
          tree: { type: "String", doc: "Pełna ścieżka drzewa kategorii, np. 'Electronics > Phones > Smartphones'." },
        },
      },
      brand: {
        type: "Brand",
        doc: "Marka produktu. Obiekt Brand jest ładowany leniwie — dane z API VTEX pobierane są dopiero przy pierwszym dostępie.",
        properties: {
          id: { type: "String", doc: "ID marki." },
          name: { type: "String", doc: "Nazwa marki." },
          title: { type: "String", doc: "Tytuł marki." },
          imageUrl: { type: "String", doc: "URL logo/obrazka marki." },
          metaTagDescription: { type: "String", doc: "Opis meta tag marki (SEO)." },
          isActive: { type: "Boolean", doc: "Czy marka jest aktywna." },
        },
      },
      similarCategories: {
        type: "List<Category>",
        doc: "Lista podobnych kategorii produktu. Każdy element ma te same pola co Category.",
        itemProperties: {
          id: { type: "String", doc: "ID kategorii." },
          name: { type: "String", doc: "Nazwa kategorii." },
          fatherCategoryId: { type: "String", doc: "ID kategorii nadrzędnej." },
          title: { type: "String", doc: "Tytuł kategorii." },
          description: { type: "String", doc: "Opis kategorii." },
          keywords: { type: "String", doc: "Słowa kluczowe." },
          isActive: { type: "Boolean", doc: "Czy aktywna." },
          tree: { type: "String", doc: "Pełna ścieżka drzewa kategorii." },
        },
      },
      variants: {
        type: "List<ProductVariant>",
        doc: "Lista wariantów produktu (SKU). Każdy wariant odpowiada jednemu SKU w VTEX i zawiera własne ceny, dostępność i oferty sprzedawców.",
        itemProperties: {
          id: { type: "String", doc: "ID wariantu/SKU." },
          name: { type: "String", doc: "Nazwa wariantu." },
          isActive: { type: "Boolean", doc: "Czy wariant jest aktywny." },
          images: { type: "List<Image>", doc: "Lista obrazków wariantu (z CatalogDataPlane)." },
          manufacturerCode: { type: "String", doc: "Kod producenta." },
          refId: { type: "String", doc: "Referencyjny ID wariantu." },
          eanIds: { type: "List<String>", doc: "Lista kodów EAN/barcode." },
          price: { type: "Double", doc: "Cena wariantu (z pierwszej oferty)." },
          sellingPrice: { type: "Double", doc: "Cena sprzedaży wariantu." },
          listPrice: { type: "Double", doc: "Cena katalogowa wariantu." },
          isAvailable: { type: "Boolean", doc: "Czy wariant jest dostępny (availableQuantity > 0)." },
          availableQuantity: { type: "Long", doc: "Suma dostępnych sztuk ze wszystkich ofert." },
          offers: {
            type: "List<OfferDTO>",
            doc: "Lista ofert sprzedawców dla tego wariantu (dane z Cart Simulation).",
            itemProperties: {
              price: { type: "Double", doc: "Cena oferty." },
              sellingPrice: { type: "Double", doc: "Cena sprzedaży oferty." },
              listPrice: { type: "Double", doc: "Cena katalogowa oferty." },
              availableQuantity: { type: "Long", doc: "Dostępna ilość." },
            },
          },
        },
      },
      defaultVariant: {
        type: "ProductVariant",
        doc: "Domyślny wariant — pierwszy dostępny wariant, lub pierwszy z listy jeśli żaden nie jest dostępny.",
        properties: {
          id: { type: "String", doc: "ID wariantu/SKU." },
          name: { type: "String", doc: "Nazwa wariantu." },
          isActive: { type: "Boolean", doc: "Czy wariant jest aktywny." },
          images: { type: "List<Image>", doc: "Obrazki wariantu." },
          manufacturerCode: { type: "String", doc: "Kod producenta." },
          refId: { type: "String", doc: "Referencyjny ID." },
          eanIds: { type: "List<String>", doc: "Kody EAN." },
          price: { type: "Double", doc: "Cena." },
          sellingPrice: { type: "Double", doc: "Cena sprzedaży." },
          listPrice: { type: "Double", doc: "Cena katalogowa." },
          isAvailable: { type: "Boolean", doc: "Czy dostępny." },
          availableQuantity: { type: "Long", doc: "Dostępna ilość." },
        },
      },
      collections: {
        type: "List<CollectionDTO>",
        doc: "Kolekcje (klastry), do których należy produkt.",
        itemProperties: {
          name: { type: "String", doc: "Nazwa kolekcji." },
          id: { type: "String", doc: "ID kolekcji." },
          isActive: { type: "Boolean", doc: "Czy kolekcja jest aktywna." },
          isHighLight: { type: "Boolean", doc: "Czy kolekcja jest wyróżniona (highlight)." },
        },
      },
      specifications: { type: "Map<String, List<String>>", doc: "Mapa specyfikacji produktu. Klucz: nazwa specyfikacji, wartość: lista wartości. Użyj .items() do iteracji w szablonie." },
      specificationsRaw: { type: "List<Specification>", doc: "Surowe obiekty specyfikacji z CatalogDataPlane (bez mapowania)." },
      specificationGroups: {
        type: "List<SpecificationGroupDTO>",
        doc: "Grupy specyfikacji produktu z podziałem na kategorie.",
        itemProperties: {
          id: { type: "Integer", doc: "ID grupy." },
          name: { type: "String", doc: "Nazwa grupy specyfikacji." },
          categoryId: { type: "Integer", doc: "ID kategorii, do której należy grupa." },
          specifications: { type: "List<SpecificationDTO>", doc: "Lista specyfikacji w grupie." },
        },
      },
      variantsSpecifications: { type: "Map<String, List<String>>", doc: "Specyfikacje SKU ze wszystkich wariantów (zagregowane)." },
      availableVariantsSpecifications: { type: "Map<String, List<String>>", doc: "Specyfikacje SKU tylko z dostępnych wariantów." },
      variantsAttributes: { type: "Map<String, List<String>>", doc: "Atrybuty ze wszystkich wariantów (zagregowane)." },
      availableVariantsAttributes: { type: "Map<String, List<String>>", doc: "Atrybuty tylko z dostępnych wariantów." },
    },
  },
};

const JINJAVA_FILTERS = [
  { name: "tojson", doc: "Konwertuje wartość na string JSON" },
  { name: "json", doc: "Escapuje wartość dla JSON output" },
  { name: "replace", doc: 'Zamienia substring: replace("old", "new")' },
  { name: "default", doc: "Wartość domyślna gdy puste" },
  { name: "upper", doc: "Zamienia na wielkie litery" },
  { name: "lower", doc: "Zamienia na małe litery" },
  { name: "capitalize", doc: "Pierwsza litera wielka" },
  { name: "trim", doc: "Usuwa białe znaki z początku i końca" },
  { name: "length", doc: "Zwraca długość stringa/listy" },
  { name: "first", doc: "Pierwszy element listy" },
  { name: "last", doc: "Ostatni element listy" },
  { name: "join", doc: 'Łączy elementy listy: join(", ")' },
  { name: "sort", doc: "Sortuje listę" },
  { name: "reverse", doc: "Odwraca listę/string" },
  { name: "round", doc: "Zaokrągla liczbę" },
  { name: "int", doc: "Konwertuje na integer" },
  { name: "float", doc: "Konwertuje na float" },
  { name: "string", doc: "Konwertuje na string" },
  { name: "list", doc: "Konwertuje na listę" },
  { name: "abs", doc: "Wartość bezwzględna" },
  { name: "batch", doc: "Dzieli na podlisty" },
  { name: "slice", doc: "Wycinek listy" },
  { name: "groupby", doc: "Grupuje po atrybucie" },
  { name: "map", doc: "Mapuje funkcję na elementy" },
  { name: "select", doc: "Filtruje elementy spełniające test" },
  { name: "reject", doc: "Filtruje elementy niespełniające testu" },
  { name: "selectattr", doc: "Filtruje po wartości atrybutu" },
  { name: "rejectattr", doc: "Odrzuca po wartości atrybutu" },
  { name: "unique", doc: "Usuwa duplikaty" },
  { name: "dictsort", doc: "Sortuje słownik po kluczu" },
  { name: "truncate", doc: "Obcina string do podanej długości" },
  { name: "wordcount", doc: "Liczy słowa w stringu" },
  { name: "striptags", doc: "Usuwa tagi HTML" },
  { name: "urlencode", doc: "Koduje URL" },
  { name: "title", doc: "Title-case string" },
  { name: "e", doc: "HTML escape" },
  { name: "escape", doc: "HTML escape (alias)" },
  { name: "safe", doc: "Oznacza string jako bezpieczny" },
  { name: "xmlattr", doc: "Konwertuje dict na atrybuty XML" },
  { name: "pprint", doc: "Pretty-print wartości" },
  { name: "indent", doc: "Dodaje wcięcia do bloku tekstu" },
  { name: "center", doc: "Centruje tekst" },
  { name: "format", doc: "Formatuje string (printf-style)" },
];

const JINJAVA_TAGS = [
  { name: "for", snippet: "for ${1:item} in ${2:list} %}", doc: "Pętla for: {% for item in list %}" },
  { name: "endfor", snippet: "endfor %}", doc: "Koniec pętli for" },
  { name: "if", snippet: "if ${1:condition} %}", doc: "Warunek if" },
  { name: "elif", snippet: "elif ${1:condition} %}", doc: "Else-if" },
  { name: "else", snippet: "else %}", doc: "Blok else" },
  { name: "endif", snippet: "endif %}", doc: "Koniec if" },
  { name: "set", snippet: "set ${1:var} = ${2:value} %}", doc: "Ustawia zmienną" },
  { name: "macro", snippet: "macro ${1:name}(${2:args}) %}", doc: "Definicja makra" },
  { name: "endmacro", snippet: "endmacro %}", doc: "Koniec makra" },
  { name: "do", snippet: "do ${1:expression} %}", doc: "Wykonuje wyrażenie (np. list.append)" },
  { name: "block", snippet: "block ${1:name} %}", doc: "Blok szablonu" },
  { name: "endblock", snippet: "endblock %}", doc: "Koniec bloku" },
  { name: "extends", snippet: "extends '${1:template}' %}", doc: "Rozszerza szablon nadrzędny" },
  { name: "include", snippet: "include '${1:template}' %}", doc: "Dołącza szablon" },
  { name: "raw", snippet: "raw %}", doc: "Surowy blok (bez przetwarzania Jinja)" },
  { name: "endraw", snippet: "endraw %}", doc: "Koniec bloku raw" },
  { name: "call", snippet: "call ${1:macro}() %}", doc: "Wywołanie makra" },
  { name: "filter", snippet: "filter ${1:filter_name} %}", doc: "Stosuje filtr do bloku" },
  { name: "endfilter", snippet: "endfilter %}", doc: "Koniec filtra" },
];

const JINJAVA_TESTS = [
  "defined", "undefined", "none", "string", "number", "integer", "float",
  "mapping", "iterable", "sequence", "callable", "sameas", "escaped",
  "even", "odd", "divisibleby", "upper", "lower", "equalto",
];

const JINJAVA_FUNCTIONS = [
  { name: "range", doc: "range(start, stop, step) — Generuje zakres liczb" },
  { name: "lipsum", doc: "lipsum(n) — Generuje lorem ipsum" },
  { name: "dict", doc: "dict(**kwargs) — Tworzy słownik" },
  { name: "cycler", doc: "cycler(*items) — Cyklicznie przechodzi przez wartości" },
  { name: "joiner", doc: 'joiner(sep) — Łączy wartości separatorem' },
  { name: "namespace", doc: "namespace(**kwargs) — Tworzy mutowalny namespace" },
];

const DEFAULT_TEMPLATE = `{%- macro get_available_variant_ids(variants) -%}
    {%- set result = [] -%}
    {%- for variant in variants -%}
        {%- if variant.isAvailable -%}
            {%- do result.append(variant.id) -%}
        {%- endif -%}
    {%- endfor -%}
    {{- result | tojson -}}
{%- endmacro -%}
{%- macro render_values(values) -%}
    {%- if values is iterable and values is not string -%}
        {%- if values|length == 1 -%}
            {{ values[0] | tojson }}
        {%- else -%}
            {{ values | tojson }}
        {%- endif -%}
    {%- else -%}
        {{ values | tojson }}
    {%- endif -%}
{%- endmacro -%}
{
    "productId": {{ product.id }},
    "name": "{{ product.name }}",
    "category": "{{ product.category.name }}",
    "categoryId": "{{ product.category.id }}",
    "categoryTree": "{{ product.category.tree }}",
    "brand": "{{ product.brand.name }}",
    "brandId": "{{ product.brand.id }}",
    "description": "{{ product.description }}",
    "isVisible": "{{ product.isVisible }}",
    "releaseDate": "{{ product.releaseDate }}",
    {%- if product.price -%}
    "price": { "value": {{ product.price }} },
    {%- endif -%}
    "collections": {{ product.collections | tojson }},
    "availableVaraintIds": {{ get_available_variant_ids(product.variants) }}
}`;

function resolveProperties(path) {
  const parts = path.split(".");
  let current = PRODUCT_SCHEMA;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!current) return null;
    if (current[part]) {
      current = current[part];
    } else if (current.properties && current.properties[part]) {
      current = current.properties[part];
    } else if (current.itemProperties) {
      if (current.itemProperties[part]) {
        current = current.itemProperties[part];
      } else return null;
    } else return null;
  }
  return current;
}

function getCompletions(path) {
  const node = resolveProperties(path);
  if (!node) return [];
  const props = node.properties || node.itemProperties;
  if (!props) return [];
  return Object.entries(props).map(([key, val]) => ({
    label: key,
    kind: val.properties || val.itemProperties ? "object" : "property",
    detail: val.type,
    documentation: val.doc,
  }));
}

function findProductPathAtPosition(lineText, column) {
  const col = column - 1;
  // Find the full dotted expression around cursor
  let start = col, end = col;
  const valid = /[a-zA-Z0-9_.]/;
  while (start > 0 && valid.test(lineText[start - 1])) start--;
  while (end < lineText.length && valid.test(lineText[end])) end++;
  const fullToken = lineText.substring(start, end);
  const m = fullToken.match(/^(product(?:\.\w+)*)$/);
  if (!m) {
    const m2 = fullToken.match(/(product(?:\.\w+)*)/);
    if (!m2) return null;
  }
  // Now find which segment the cursor is actually on
  // Split into segments with their positions
  let segStart = start;
  const segments = [];
  for (const part of fullToken.split(".")) {
    segments.push({ name: part, start: segStart, end: segStart + part.length });
    segStart += part.length + 1; // +1 for the dot
  }
  // Find the segment the cursor (col) falls into
  let clickedIdx = segments.length - 1;
  for (let i = 0; i < segments.length; i++) {
    if (col >= segments[i].start && col < segments[i].end) {
      clickedIdx = i;
      break;
    }
    // cursor is on the dot between segments[i] and segments[i+1] — treat as segments[i]
    if (i < segments.length - 1 && col === segments[i].end) {
      clickedIdx = i;
      break;
    }
  }
  // Build path up to and including the clicked segment
  const path = segments.slice(0, clickedIdx + 1).map(s => s.name).join(".");
  if (/^product(\.\w+)*$/.test(path)) return path;
  return null;
}

const MONACO_CDN = "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs";

const TYPE_ICONS = {
  String: "🔤", Boolean: "✅", Double: "💰", Integer: "🔢", Long: "🔢",
  "List<String>": "📋", "Map<String, List<String>>": "🗂️",
};
function iconFor(type) {
  if (!type) return "📦";
  for (const [k, v] of Object.entries(TYPE_ICONS)) { if (type.includes(k)) return v; }
  if (type.startsWith("List<")) return "📋";
  return "📦";
}

function InspectorPanel({ path, node, onNavigate, onClose }) {
  if (!node) return null;
  const props = node.properties || node.itemProperties;
  const isList = node.type && node.type.startsWith("List<");
  const isMap = node.type && node.type.startsWith("Map<");

  return (
    <div style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: 420, background: "#0d1117", borderLeft: "2px solid #1f6feb", zIndex: 100, display: "flex", flexDirection: "column", boxShadow: "-8px 0 32px rgba(0,0,0,0.5)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", background: "#161b22", borderBottom: "1px solid #30363d" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 18 }}>{iconFor(node.type)}</span>
          <span style={{ fontWeight: 700, fontSize: 15, color: "#58a6ff" }}>Inspektor obiektu</span>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "#8b949e", fontSize: 20, cursor: "pointer", padding: "0 4px", lineHeight: 1 }}>✕</button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 18 }}>
        {/* Breadcrumb */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 14, fontSize: 12 }}>
          {path.split(".").map((seg, i, arr) => {
            const subPath = arr.slice(0, i + 1).join(".");
            const isLast = i === arr.length - 1;
            return (
              <span key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <button
                  onClick={() => !isLast && onNavigate(subPath)}
                  style={{
                    background: isLast ? "#1f6feb33" : "transparent",
                    border: isLast ? "1px solid #1f6feb55" : "1px solid transparent",
                    color: isLast ? "#58a6ff" : "#8b949e",
                    borderRadius: 4, padding: "2px 6px", cursor: isLast ? "default" : "pointer",
                    fontSize: 12, fontFamily: "monospace", fontWeight: isLast ? 600 : 400,
                  }}
                >{seg}</button>
                {!isLast && <span style={{ color: "#484f58" }}>›</span>}
              </span>
            );
          })}
        </div>

        {/* Type badge */}
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#21262d", borderRadius: 8, padding: "5px 12px", marginBottom: 12, border: "1px solid #30363d" }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#d2a8ff", fontFamily: "monospace" }}>{node.type || "Object"}</span>
          {isList && <span style={{ fontSize: 10, background: "#1f6feb33", color: "#58a6ff", padding: "1px 6px", borderRadius: 6 }}>iterable</span>}
          {isMap && <span style={{ fontSize: 10, background: "#f0883e33", color: "#f0883e", padding: "1px 6px", borderRadius: 6 }}>key-value</span>}
        </div>

        {/* Description */}
        <div style={{ background: "#161b22", borderRadius: 8, padding: "12px 14px", marginBottom: 16, border: "1px solid #30363d", fontSize: 13, lineHeight: 1.6, color: "#c9d1d9" }}>
          {node.doc || "Brak opisu."}
        </div>

        {/* Usage example */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: "#8b949e", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Użycie w szablonie</div>
          <div style={{ background: "#161b22", borderRadius: 8, padding: "10px 14px", border: "1px solid #30363d", fontFamily: "monospace", fontSize: 12 }}>
            {isMap ? (
              <div>
                <div style={{ color: "#c586c0" }}>{`{%- for key, values in ${path}.items() -%}`}</div>
                <div style={{ color: "#9cdcfe", paddingLeft: 16 }}>{`{{ key }}: {{ values | tojson }}`}</div>
                <div style={{ color: "#c586c0" }}>{`{%- endfor -%}`}</div>
              </div>
            ) : isList ? (
              <div>
                <div style={{ color: "#c586c0" }}>{`{%- for item in ${path} -%}`}</div>
                <div style={{ color: "#9cdcfe", paddingLeft: 16 }}>{`{{ item }}`}</div>
                <div style={{ color: "#c586c0" }}>{`{%- endfor -%}`}</div>
              </div>
            ) : props ? (
              <div style={{ color: "#dcdcaa" }}>{`{{ ${path}.${Object.keys(props)[0] || "..."} }}`}</div>
            ) : (
              <div style={{ color: "#dcdcaa" }}>{`{{ ${path} }}`}</div>
            )}
          </div>
        </div>

        {/* Properties */}
        {props && (
          <div>
            <div style={{ fontSize: 11, color: "#8b949e", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
              {isList ? "Pola elementu listy" : "Pola obiektu"} ({Object.keys(props).length})
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {Object.entries(props).map(([key, val]) => {
                const hasChildren = val.properties || val.itemProperties;
                return (
                  <div
                    key={key}
                    onClick={() => hasChildren && onNavigate(`${path}.${key}`)}
                    style={{
                      display: "flex", alignItems: "flex-start", gap: 10,
                      padding: "10px 12px", background: "#161b22", borderRadius: 8,
                      border: "1px solid #21262d", cursor: hasChildren ? "pointer" : "default",
                      transition: "all 0.15s",
                    }}
                    onMouseEnter={e => { if (hasChildren) { e.currentTarget.style.borderColor = "#1f6feb"; e.currentTarget.style.background = "#1f6feb0a"; }}}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = "#21262d"; e.currentTarget.style.background = "#161b22"; }}
                  >
                    <span style={{ fontSize: 14, marginTop: 1 }}>{iconFor(val.type)}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
                        <code style={{ color: hasChildren ? "#79c0ff" : "#7ee787", fontSize: 13, fontWeight: 500 }}>{key}</code>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 11, color: "#8b949e", background: "#21262d", padding: "1px 7px", borderRadius: 8, whiteSpace: "nowrap" }}>{val.type}</span>
                          {hasChildren && <span style={{ color: "#484f58", fontSize: 14 }}>›</span>}
                        </div>
                      </div>
                      <div style={{ color: "#8b949e", fontSize: 11, lineHeight: 1.4 }}>{val.doc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* No properties — leaf node */}
        {!props && !isMap && (
          <div style={{ background: "#161b22", borderRadius: 8, padding: 14, border: "1px solid #21262d" }}>
            <div style={{ fontSize: 11, color: "#8b949e", marginBottom: 4 }}>Wartość prymitywna</div>
            <div style={{ fontSize: 13, color: "#c9d1d9" }}>To pole nie posiada pól zagnieżdżonych. Możesz użyć go bezpośrednio w szablonie lub z filtrem:</div>
            <code style={{ display: "block", marginTop: 8, color: "#dcdcaa", fontSize: 12 }}>{`{{ ${path} | tojson }}`}</code>
          </div>
        )}

        {isMap && !props && (
          <div style={{ background: "#161b22", borderRadius: 8, padding: 14, border: "1px solid #21262d" }}>
            <div style={{ fontSize: 11, color: "#8b949e", marginBottom: 4 }}>Mapa (klucz-wartość)</div>
            <div style={{ fontSize: 13, color: "#c9d1d9", lineHeight: 1.5 }}>
              Iteruj przez mapę za pomocą <code style={{ color: "#d2a8ff" }}>.items()</code>. Klucze to nazwy (String), wartości to listy stringów.
            </div>
          </div>
        )}
      </div>

      {/* Footer hint */}
      <div style={{ padding: "10px 18px", borderTop: "1px solid #30363d", background: "#161b22", fontSize: 11, color: "#484f58", display: "flex", gap: 12 }}>
        <span>💡 <strong style={{ color: "#8b949e" }}>Ctrl+Click</strong> w edytorze na dowolne pole product</span>
      </div>
    </div>
  );
}

export default function JinjavaEditor() {
  const editorRef = useRef(null);
  const containerRef = useRef(null);
  const monacoRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [info, setInfo] = useState(null);
  const [showRef, setShowRef] = useState(false);
  const [inspector, setInspector] = useState(null); // { path, node }

  const openInspector = useCallback((path) => {
    const node = resolveProperties(path);
    if (node) setInspector({ path, node });
  }, []);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = `${MONACO_CDN}/loader.min.js`;
    script.onload = () => {
      window.require.config({ paths: { vs: MONACO_CDN } });
      window.require(["vs/editor/editor.main"], (monaco) => {
        monacoRef.current = monaco;

        monaco.languages.register({ id: "jinjava" });

        monaco.languages.setMonarchTokensProvider("jinjava", {
          tokenizer: {
            root: [
              [/\{%-?\s*/, { token: "delimiter.tag", next: "@tag" }],
              [/\{\{-?\s*/, { token: "delimiter.expression", next: "@expression" }],
              [/\{#/, { token: "comment.jinja", next: "@comment" }],
              [/"([^"\\]|\\.)*$/, "string.invalid"],
              [/"/, { token: "string.json", next: "@jsonstring" }],
              [/[{}[\],:]/, "delimiter.json"],
              [/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/, "number.json"],
              [/\b(?:true|false|null)\b/, "keyword.json"],
            ],
            tag: [
              [/-?\s*%\}/, { token: "delimiter.tag", next: "@root" }],
              [/\b(for|endfor|if|elif|else|endif|set|macro|endmacro|do|block|endblock|extends|include|raw|endraw|call|filter|endfilter|import|from|with|endwith)\b/, "keyword.tag"],
              [/\b(not|and|or|in|is)\b/, "keyword.operator"],
              [/\b(true|false|none|True|False|None)\b/, "constant"],
              [/'[^']*'/, "string"],
              [/"[^"]*"/, "string"],
              [/\d+(\.\d+)?/, "number"],
              [/\b(product)\b/, "variable.context"],
              [/[a-zA-Z_]\w*/, "variable"],
              [/[|]/, "delimiter.pipe"],
              [/[().,\[\]]/, "delimiter"],
              [/[=!<>]=?/, "operator"],
              [/\s+/, "white"],
            ],
            expression: [
              [/-?\s*\}\}/, { token: "delimiter.expression", next: "@root" }],
              [/\b(not|and|or|in|is)\b/, "keyword.operator"],
              [/\b(true|false|none|True|False|None)\b/, "constant"],
              [/'[^']*'/, "string"],
              [/"[^"]*"/, "string"],
              [/\d+(\.\d+)?/, "number"],
              [/\b(product)\b/, "variable.context"],
              [/[a-zA-Z_]\w*/, "variable"],
              [/[|]/, "delimiter.pipe"],
              [/[().,\[\]]/, "delimiter"],
              [/[=!<>]=?/, "operator"],
              [/\s+/, "white"],
            ],
            comment: [
              [/#\}/, { token: "comment.jinja", next: "@root" }],
              [/./, "comment.jinja"],
            ],
            jsonstring: [
              [/\{\{-?\s*/, { token: "delimiter.expression", next: "@expression" }],
              [/[^\\"{{]+/, "string.json"],
              [/\\./, "string.escape"],
              [/"/, { token: "string.json", next: "@root" }],
            ],
          },
        });

        monaco.editor.defineTheme("jinjava-dark", {
          base: "vs-dark",
          inherit: true,
          rules: [
            { token: "delimiter.tag", foreground: "C586C0", fontStyle: "bold" },
            { token: "delimiter.expression", foreground: "DCDCAA", fontStyle: "bold" },
            { token: "keyword.tag", foreground: "C586C0" },
            { token: "keyword.operator", foreground: "C586C0" },
            { token: "variable.context", foreground: "4EC9B0", fontStyle: "bold" },
            { token: "variable", foreground: "9CDCFE" },
            { token: "string", foreground: "CE9178" },
            { token: "string.json", foreground: "CE9178" },
            { token: "number", foreground: "B5CEA8" },
            { token: "number.json", foreground: "B5CEA8" },
            { token: "constant", foreground: "569CD6" },
            { token: "comment.jinja", foreground: "6A9955", fontStyle: "italic" },
            { token: "delimiter.pipe", foreground: "DCDCAA", fontStyle: "bold" },
            { token: "delimiter.json", foreground: "808080" },
            { token: "keyword.json", foreground: "569CD6" },
            { token: "operator", foreground: "D4D4D4" },
          ],
          colors: {
            "editor.background": "#0d1117",
            "editor.foreground": "#c9d1d9",
            "editorLineNumber.foreground": "#484f58",
            "editorLineNumber.activeForeground": "#c9d1d9",
            "editor.selectionBackground": "#264f78",
            "editor.lineHighlightBackground": "#161b22",
            "editorCursor.foreground": "#58a6ff",
            "editorIndentGuide.background": "#21262d",
            "editorWidget.background": "#161b22",
            "editorSuggestWidget.background": "#161b22",
            "editorSuggestWidget.border": "#30363d",
            "editorSuggestWidget.selectedBackground": "#1f6feb33",
            "editorSuggestWidget.highlightForeground": "#58a6ff",
            "list.hoverBackground": "#1f6feb22",
          },
        });

        monaco.languages.registerCompletionItemProvider("jinjava", {
          triggerCharacters: [".", "{", "%", "|", " "],
          provideCompletionItems: (model, position) => {
            const line = model.getLineContent(position.lineNumber);
            const col = position.column - 1;
            const textBefore = line.substring(0, col);
            const suggestions = [];
            const inExpr = /\{\{[^}]*$/.test(textBefore) || /\{%-?[^%]*$/.test(textBefore);
            const dotMatch = textBefore.match(/((?:product)(?:\.\w+)*)\.(\w*)$/);

            if (dotMatch) {
              const path = dotMatch[1];
              const completions = getCompletions(path);
              const word = model.getWordUntilPosition(position);
              const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
              completions.forEach(c => {
                suggestions.push({
                  label: c.label,
                  kind: c.kind === "object" ? monaco.languages.CompletionItemKind.Module : monaco.languages.CompletionItemKind.Property,
                  detail: c.detail, documentation: c.documentation, insertText: c.label, range, sortText: "0" + c.label,
                });
              });
              return { suggestions };
            }

            if (inExpr) {
              const word = model.getWordUntilPosition(position);
              const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
              if (/\|\s*(\w*)$/.test(textBefore)) {
                JINJAVA_FILTERS.forEach(f => {
                  suggestions.push({ label: f.name, kind: monaco.languages.CompletionItemKind.Function, detail: "filter", documentation: f.doc, insertText: f.name, range, sortText: "0" + f.name });
                });
                return { suggestions };
              }
              if (/\bis\s+(not\s+)?(\w*)$/.test(textBefore)) {
                JINJAVA_TESTS.forEach(t => {
                  suggestions.push({ label: t, kind: monaco.languages.CompletionItemKind.Keyword, detail: "test", documentation: `Jinjava test: ${t}`, insertText: t, range });
                });
                return { suggestions };
              }
              suggestions.push({ label: "product", kind: monaco.languages.CompletionItemKind.Variable, detail: "ProductContext", documentation: "VTEX Product context", insertText: "product", range, sortText: "0product" });
              JINJAVA_FUNCTIONS.forEach(fn => { suggestions.push({ label: fn.name, kind: monaco.languages.CompletionItemKind.Function, detail: "function", documentation: fn.doc, insertText: fn.name, range }); });
              ["not", "and", "or", "in", "is", "true", "false", "none"].forEach(kw => { suggestions.push({ label: kw, kind: monaco.languages.CompletionItemKind.Keyword, insertText: kw, range }); });
            }

            if (/\{%-?\s*(\w*)$/.test(textBefore)) {
              const word = model.getWordUntilPosition(position);
              const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
              JINJAVA_TAGS.forEach(tag => {
                suggestions.push({ label: tag.name, kind: monaco.languages.CompletionItemKind.Snippet, detail: "tag", documentation: tag.doc, insertText: tag.snippet, insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, range });
              });
            }
            return { suggestions };
          },
        });

        monaco.languages.registerHoverProvider("jinjava", {
          provideHover: (model, position) => {
            const line = model.getLineContent(position.lineNumber);
            const word = model.getWordAtPosition(position);
            if (!word) return null;
            const before = line.substring(0, word.endColumn - 1);
            const pathMatch = before.match(/(product(?:\.\w+)*)$/);
            if (pathMatch) {
              const fullPath = pathMatch[1];
              const node = resolveProperties(fullPath);
              if (node) {
                const contents = [
                  { value: `**${fullPath}**` },
                  { value: `Type: \`${node.type || "Object"}\`` },
                ];
                if (node.doc) contents.push({ value: node.doc });
                contents.push({ value: "💡 *Ctrl+Click aby otworzyć inspektor obiektu*" });
                return { range: new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn), contents };
              }
            }
            const filter = JINJAVA_FILTERS.find(f => f.name === word.word);
            if (filter) return { range: new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn), contents: [{ value: `**${filter.name}** — filter` }, { value: filter.doc }] };
            return null;
          },
        });

        const editor = monaco.editor.create(containerRef.current, {
          value: DEFAULT_TEMPLATE,
          language: "jinjava",
          theme: "jinjava-dark",
          fontSize: 14,
          fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
          lineNumbers: "on",
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          wordWrap: "on",
          tabSize: 4,
          automaticLayout: true,
          suggestOnTriggerCharacters: true,
          quickSuggestions: { other: true, strings: true, comments: false },
          padding: { top: 16, bottom: 16 },
          renderLineHighlight: "line",
          bracketPairColorization: { enabled: true },
          guides: { bracketPairs: true, indentation: true },
          smoothScrolling: true,
          cursorSmoothCaretAnimation: "on",
          cursorBlinking: "smooth",
        });

        editorRef.current = editor;

        // Ctrl+Click handler — open inspector only on actual click
        editor.onMouseDown(e => {
          if (e.event.ctrlKey && e.target.position) {
            const line = editor.getModel().getLineContent(e.target.position.lineNumber);
            const fullPath = findProductPathAtPosition(line, e.target.position.column);
            if (fullPath) {
              const node = resolveProperties(fullPath);
              if (node) {
                e.event.preventDefault();
                e.event.stopPropagation();
                openInspector(fullPath);
              }
            }
          }
        });

        editor.onDidChangeCursorPosition(e => {
          const pos = e.position;
          setInfo(`Ln ${pos.lineNumber}, Col ${pos.column}`);
        });

        setLoaded(true);
      });
    };
    document.head.appendChild(script);
    return () => { if (editorRef.current) editorRef.current.dispose(); };
  }, [openInspector]);

  const insertSnippet = useCallback((text) => {
    const editor = editorRef.current;
    if (!editor) return;
    const sel = editor.getSelection();
    editor.executeEdits("snippet", [{ range: sel, text }]);
    editor.focus();
  }, []);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: "#0d1117", color: "#c9d1d9", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
      {/* Toolbar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", background: "#161b22", borderBottom: "1px solid #30363d" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#3fb950" }} />
          <span style={{ fontWeight: 600, fontSize: 15 }}>Jinjava Template Editor</span>
          <span style={{ fontSize: 12, color: "#8b949e", background: "#21262d", padding: "2px 8px", borderRadius: 12 }}>VTEX Product Context</span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => openInspector("product")} style={{ background: "#21262d", color: "#c9d1d9", border: "1px solid #30363d", borderRadius: 6, padding: "6px 14px", fontSize: 13, cursor: "pointer", transition: "all 0.15s" }} title="Otwórz inspektor obiektu product">
            🔍 Product
          </button>
          <button onClick={() => setShowRef(p => !p)} style={{ background: showRef ? "#1f6feb" : "#21262d", color: showRef ? "#fff" : "#c9d1d9", border: "1px solid #30363d", borderRadius: 6, padding: "6px 14px", fontSize: 13, cursor: "pointer", fontWeight: 500, transition: "all 0.15s" }}>
            📖 Filtry & Tagi
          </button>
          <button onClick={() => insertSnippet("{{ product. }}")} style={{ background: "#21262d", color: "#c9d1d9", border: "1px solid #30363d", borderRadius: 6, padding: "6px 14px", fontSize: 13, cursor: "pointer" }}>
            {"{{ }}"}
          </button>
          <button onClick={() => insertSnippet("{%  %}")} style={{ background: "#21262d", color: "#c9d1d9", border: "1px solid #30363d", borderRadius: 6, padding: "6px 14px", fontSize: 13, cursor: "pointer" }}>
            {"{% %}"}
          </button>
        </div>
      </div>

      {/* Editor + Panels */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden", position: "relative" }}>
        <div ref={containerRef} style={{ flex: 1 }} />

        {/* Inspector Panel (Ctrl+Click) */}
        {inspector && (
          <InspectorPanel
            path={inspector.path}
            node={inspector.node}
            onNavigate={openInspector}
            onClose={() => { setInspector(null); editorRef.current?.focus(); }}
          />
        )}

        {/* Filters & Tags Reference */}
        {showRef && !inspector && (
          <div style={{ width: 340, background: "#161b22", borderLeft: "1px solid #30363d", overflow: "auto", padding: 16, fontSize: 13 }}>
            <h3 style={{ margin: "0 0 12px", color: "#58a6ff", fontSize: 14 }}>Filtry Jinjava</h3>
            {JINJAVA_FILTERS.map(f => (
              <div key={f.name} style={{ display: "flex", justifyContent: "space-between", padding: "6px 8px", borderBottom: "1px solid #21262d" }}>
                <code style={{ color: "#d2a8ff", fontSize: 12 }}>{f.name}</code>
                <span style={{ color: "#8b949e", fontSize: 11, textAlign: "right", maxWidth: 200 }}>{f.doc}</span>
              </div>
            ))}
            <h3 style={{ margin: "16px 0 8px", color: "#58a6ff", fontSize: 14 }}>Tagi</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {JINJAVA_TAGS.map(t => (
                <span key={t.name} title={t.doc} style={{ fontSize: 11, background: "#0d1117", border: "1px solid #21262d", padding: "2px 8px", borderRadius: 10, color: "#ff7b72", cursor: "help" }}>
                  {t.name}
                </span>
              ))}
            </div>
            <h3 style={{ margin: "16px 0 8px", color: "#58a6ff", fontSize: 14 }}>Testy (is ...)</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {JINJAVA_TESTS.map(t => (
                <span key={t} style={{ fontSize: 11, background: "#0d1117", border: "1px solid #21262d", padding: "2px 8px", borderRadius: 10, color: "#7ee787" }}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Status bar */}
      <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 20px", background: "#161b22", borderTop: "1px solid #30363d", fontSize: 12, color: "#8b949e" }}>
        <div style={{ display: "flex", gap: 16 }}>
          <span>Jinjava</span>
          <span>{info || "Ln 1, Col 1"}</span>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          <span>UTF-8</span>
          <span>Ctrl+Click → inspektor obiektu</span>
          <span>Ctrl+Space → podpowiedzi</span>
        </div>
      </div>
    </div>
  );
}