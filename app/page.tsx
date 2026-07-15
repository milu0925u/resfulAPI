import { Fragment } from 'react';

// 專有名詞 -> hover 提示文字
const TERM_TOOLTIPS: Record<string, string> = {
  '等冪': '執行一次跟執行一萬次，對伺服器造成的狀態改變是一樣的',
  '安全': '唯讀 (Read-only)，不會對伺服器上的資料造成任何變更',
};

function TermTooltip({ term }: { term: string }) {
  return (
    <span className="relative inline-block group cursor-help border-b border-dotted border-gray-500">
      {term}
      <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 rounded-md bg-gray-900 px-3 py-2 text-xs font-normal text-white shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity z-20">
        {TERM_TOOLTIPS[term]}
        <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-gray-900"></span>
      </span>
    </span>
  );
}

// 將文字中出現的專有名詞（如「等冪」「安全」）替換為帶 hover 提示的元件
function withTermTooltips(text: string) {
  const pattern = new RegExp(`(${Object.keys(TERM_TOOLTIPS).join('|')})`, 'g');
  const parts = text.split(pattern);
  return parts.map((part, i) =>
    TERM_TOOLTIPS[part] ? <TermTooltip key={i} term={part} /> : <Fragment key={i}>{part}</Fragment>
  );
}

export default function Home() {

// 將 CSV 資料轉換為靜態陣列
const httpMethods = [
  {
    method: 'GET',
    definition: '獲取資源。必須是安全（Safe）且等冪（Idempotent）的，代表多次呼叫不會改變伺服器狀態與資料。',
    scenario: '查詢資源列表、查詢單一資源詳情。\n\n【req.params】用於指定「唯一資源」，例如取得 ID 為 123 的使用者：/api/users/123。\n\n【req.query】用於「篩選、分頁、排序」等附加條件，例如：/api/users?page=2&limit=10。',
    correct: '【方法一：路徑參數 req.params】\nGET /api/users/123\n\n回應：200 OK\n{\n  "id": 123,\n  "name": "Alex"\n}\n\n【方法二：查詢字串 req.query】\nGET /api/users?id=123\n\n回應：200 OK\n{\n  "id": 123,\n  "name": "Alex"\n}',
    incorrect: '【用 GET 來刪除或修改資料】\nGET /api/users/delete?id=123\n\n回應：200 OK',
    reason: '1. GET 方法不應具有「副作用」，不該用來變更伺服器狀態（如修改或刪除）。\n2. 網址中不應包含動詞（如 /delete）。'
  },
  {
    method: 'POST',
    definition: '建立新資源，或執行特定的「非等冪行為」（例如狀態重置、特定動作觸發如 Swap 交換）。',
    scenario: '1. 新增一筆資料。\n2. 執行複雜動作，例如：將 A 資源與 B 資源進行「交換 (Swap)」或轉移。\n\n取值方式：req.body（整包新增的資料）。',
    correct: '【建立新使用者】\nPOST /api/users\nBody: {"name": "Alex"}\n回應：201 Created',
    incorrect: '【在 URL 帶有重複動詞】\nPOST /api/users/create',
    reason: '1. 若是針對特定資源的更新，應使用 PUT 或 PATCH，而非 POST。\n2. RESTful 路由應以「資源(名詞)」為主，避免 /create 等動詞出現在路徑。'
  },
  {
    method: 'PATCH',
    definition: '對已知資源進行「部分更新」（Partial Update）。用戶端僅需傳送需要修改的欄位，其餘欄位保持原樣。\n對記憶體的影響：相當於把新資料「合併」進舊物件（如 Object.assign(obj, patch) 或 {...obj, ...patch}），只覆蓋有傳入的屬性，其餘保留原本記憶體中的值。',
    scenario: '當資源包含眾多項目，但使用者只想修改其中一個項目（如修改電話號碼）時，最適合使用 PATCH。\n\n取值方式：req.params（取得要修改的資源 ID，如 :id）+ req.body（要修改的內容）。',
    correct: '【只傳需要修改的欄位】\nPATCH /api/users/123\nBody: { "phone": "0912345678" }\n\n回應：204 No Content (伺服器僅更新 phone，其餘欄位保持原樣；無回應內容，僅告知前端「已更新成功」)',
    incorrect: '【誤把 PATCH 當 PUT，整包送出】\nPATCH /api/users/123\nBody: {\n  "id": 123,\n  "name": "Alex",\n  "email": "alex@example.com",\n  "phone": "0912345678"\n}',
    reason: '雖然結果正確，但違背 PATCH「僅送修改欄位」的設計初衷，多餘資料徒增風險（例如覆蓋到其他人剛更新的欄位、增加傳輸與資安風險）。若每次都送整包資料，應直接用 PUT，而非 PATCH。'
  },
  {
    method: 'PUT',
    definition: '對已知資源進行「完整覆蓋」（Full Update/Replace）。用戶端須傳送資源的完整內容，未傳送的欄位視為清空。必須是等冪的。\n對記憶體的影響：相當於用新物件「整個取代」舊物件（如 obj = newObj），舊物件原本的屬性全部被捨棄。',
    scenario: '整筆資源以新內容取代舊內容，例如使用者一次更新完整的個人資料表單。\n\n取值方式：req.params（取得要覆蓋的資源 ID）+ req.body（完整覆蓋內容）。',
    correct: '【整筆覆蓋使用者資料】\nPUT /api/users/123\nBody: { "name": "Alex", "phone": "0912345678", "email": "a@x.com" }\n\n回應：200 OK（所有欄位皆以傳入內容覆蓋）',
    incorrect: '【只傳部分欄位卻用 PUT】\nPUT /api/users/123\nBody: { "phone": "0912345678" }',
    reason: 'PUT 語意是整體覆蓋，未傳入的欄位會被視為不存在而清空。只想改單一欄位應改用 PATCH。'
  },
  {
    method: 'DELETE',
    definition: '刪除指定資源。應為等冪操作：重複呼叫最終狀態相同（第一次刪除成功，之後再刪回傳 404 仍屬等冪）。',
    scenario: '刪除單一資源，資源 ID 應放在路徑參數中。\n\n取值方式：req.params（帶入使用者 ID，即刪除該筆資料，不需要 req.body）。',
    correct: '【刪除 ID 為 123 的使用者】\nDELETE /api/users/123\n\n回應：204 No Content',
    incorrect: '【用 POST 搭配路徑動詞刪除】\nPOST /api/users/delete\nBody: { "id": 123 }',
    reason: '刪除動作應直接對資源路徑發送 DELETE，不需也不應透過 Body 傳遞要刪除的 ID。'
  }
];

const dataRetrievals = [
  {
    method: 'req.body',
    format: '【請求主體 (Request Body)】\n方法：POST / PATCH / PUT\nContent-Type: application/json\n\n傳送內容：\n{\n  "username": "charles",\n  "email": "charles@example.com"\n}',
    backendCode: '// 後端從請求主體中解析 JSON 資料 ([FromBody])\n[HttpPost("api/users")]\npublic IActionResult CreateUser([FromBody] UserDto user)\n{\n    Console.WriteLine(user.Username); // 輸出: charles\n    return StatusCode(201, new { success = true });\n}',
    description: '1. 資料被封裝在 HTTP 請求的 Body 中，不會顯示在網址列上，安全性較高。\n2. 適用於傳遞「結構複雜」、「資料量大」或包含「敏感資訊」的場景。\n3. 主要配合 POST、PUT、PATCH 使用。GET 方法不建議攜帶 Body。'
  },
  {
    method: 'req.params',
    format: '【路徑參數 (Route Parameters)】\n路由定義：/api/users/{id}\n\n實際請求 URL：\nhttp://localhost:3000/api/users/9527\n(其中的 9527 會被自動對應到 {id})',
    backendCode: '// 後端從 URL 路徑中直接擷取變數 ([FromRoute])\n[HttpGet("api/users/{id}")]\npublic IActionResult GetUser([FromRoute] string id)\n{\n    Console.WriteLine(id); // 輸出: "9527"\n    return Ok(new { userId = id });\n}',
    description: '1. 參數是 URL 路徑的「一部分」，直接用來識別與定位「某個特定的資源」。\n2. 在 RESTful 設計中，資源的唯一識別碼固定會放在路徑參數中。'
  },
  {
    method: 'req.query',
    format: '【查詢字串 (Query String)】\n路由定義：/api/users\n\n實際請求 URL：\nhttp://localhost:3000/api/users?page=2&limit=10&sort=name\n(? 後面的 key=value 會被解析為 query 參數)',
    backendCode: '// 後端從 URL 查詢字串中取得篩選條件 ([FromQuery])\n[HttpGet("api/users")]\npublic IActionResult GetUsers([FromQuery] int page, [FromQuery] int limit, [FromQuery] string sort)\n{\n    Console.WriteLine(page); // 輸出: 2\n    return Ok(new { page, limit, sort });\n}',
    description: '1. 用於「篩選、分頁、排序」等非必要的附加條件，不用來指定唯一資源。\n2. 幾乎只搭配 GET 使用，是 GET 帶參數的標準方式。\n3. ASP.NET Core 會自動依參數型別做轉換（如 int、string）。'
  }
];

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-12 text-center">
          <span className="inline-block px-3 py-1 mb-4 text-xs font-bold tracking-wider text-blue-600 bg-blue-100 rounded-full">HTTP / RESTful API</span>
          <h1 className="text-4xl font-extrabold text-gray-900 mb-4">RESTful API 設計與資料取用規範指南</h1>
          <p className="text-lg text-gray-600">提供前後端開發人員一致的 API 設計標準與參數傳遞規範</p>
        </header>

        {/* Section 0: 什麼是 HTTP 協定 */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-800 border-b-2 border-gray-400 pb-2 mb-6">什麼是 HTTP 協定？</h2>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-700 mb-4">
              HTTP（HyperText Transfer Protocol）是一種<strong>無狀態（Stateless）</strong>的應用層通訊協定，定義了用戶端（Client）與伺服器（Server）之間如何透過「請求（Request）／回應（Response）」交換資料。
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div className="bg-gray-50 rounded-md p-4 border border-gray-100">
                <p className="font-semibold text-gray-900 mb-1">請求／回應模型</p>
                <p className="text-gray-500">Client 發送 Request，Server 處理後回傳 Response。</p>
              </div>
              <div className="bg-gray-50 rounded-md p-4 border border-gray-100">
                <p className="font-semibold text-gray-900 mb-1">無狀態</p>
                <p className="text-gray-500">每次請求互相獨立，Server 不記住前一次請求的狀態。</p>
              </div>
              <div className="bg-gray-50 rounded-md p-4 border border-gray-100">
                <p className="font-semibold text-gray-900 mb-1">以資源為中心</p>
                <p className="text-gray-500">URL 代表資源（名詞），HTTP Method 代表對資源的操作（動詞）。</p>
              </div>
              <div className="bg-gray-50 rounded-md p-4 border border-gray-100">
                <p className="font-semibold text-gray-900 mb-1">組成要素</p>
                <p className="text-gray-500">Method + URL + Headers + Body，回應則含 Status Code。</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: HTTP 方法設計指南 */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-800 border-b-2 border-blue-500 pb-2 mb-6">HTTP 方法設計指南</h2>
          <div className="overflow-x-auto bg-white rounded-lg shadow">
            <table className="min-w-full text-sm text-left text-gray-600">
              <thead className="text-xs text-gray-700 uppercase bg-gray-100">
                <tr>
                  <th className="px-6 py-4 font-bold w-24">HTTP 方法</th>
                  <th className="px-6 py-4 font-bold">定義與核心觀念</th>
                  <th className="px-6 py-4 font-bold">正確設計範例 (Correct)</th>
                  <th className="px-6 py-4 font-bold">錯誤設計範例與分析</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {httpMethods.map((item, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-bold text-blue-600 align-top">{item.method}</td>
                    <td className="px-6 py-4 align-top whitespace-pre-wrap">
                      <p className="font-semibold text-gray-900 mb-2">{withTermTooltips(item.definition)}</p>
                      <p className="text-gray-500">{item.scenario}</p>
                    </td>
                    <td className="px-6 py-4 align-top">
                      <pre className="bg-green-50 text-green-800 p-3 rounded-md border border-green-200 whitespace-pre-wrap text-xs font-mono">
                        {item.correct}
                      </pre>
                    </td>
                    <td className="px-6 py-4 align-top">
                      <pre className="bg-red-50 text-red-800 p-3 rounded-md border border-red-200 whitespace-pre-wrap text-xs font-mono mb-2">
                        {item.incorrect}
                      </pre>
                      <p className="text-xs text-gray-600 whitespace-pre-wrap">
                        <strong>錯誤原因：</strong><br/>{item.reason}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 2: 資料取用方式說明 */}
        <section>
          <h2 className="text-2xl font-bold text-gray-800 border-b-2 border-indigo-500 pb-2 mb-6">前端傳參與後端資料取用方式</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {dataRetrievals.map((item, idx) => (
              <div key={idx} className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-100">
                <div className="bg-indigo-50 px-6 py-4 border-b border-gray-200">
                  <h3 className="text-xl font-bold text-indigo-700">{item.method}</h3>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <h4 className="font-semibold text-gray-800 mb-2">對應 API 格式與 URL</h4>
                    <pre className="bg-gray-800 text-gray-100 p-3 rounded-md whitespace-pre-wrap text-xs font-mono">
                      {item.format}
                    </pre>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-800 mb-2">後端讀取程式碼範例 (C# ASP.NET Core)</h4>
                    <pre className="bg-gray-800 text-green-400 p-3 rounded-md whitespace-pre-wrap text-xs font-mono">
                      {item.backendCode}
                    </pre>
                  </div>
                  <div className="bg-blue-50 p-4 rounded-md">
                    <h4 className="font-semibold text-blue-800 mb-1">說明與適用情境</h4>
                    <p className="text-sm text-blue-700 whitespace-pre-wrap">{item.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
        
        <footer className="mt-16 text-center text-gray-400 text-sm pb-8">
          <p>© {new Date().getFullYear()} API Documentation Guide. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}