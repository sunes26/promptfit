## 1. 완성 코드 (파일 하나)

```html
<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>책벌레 모임</title>
<style>
  /* ===== 고치는 곳 1: 색깔 (초록색 계열) ===== */
  :root {
    --main: #3f7d58;      /* 진한 초록: 제목, 버튼 */
    --main-dark: #2f6044; /* 버튼에 마우스를 올렸을 때 */
    --soft: #e8f1ea;      /* 연한 초록: 카드 배경 */
    --bg: #f6faf6;        /* 페이지 전체 배경 */
    --text: #26352b;      /* 글자색 */
  }

  * { box-sizing: border-box; }

  body {
    margin: 0;
    font-family: "Malgun Gothic", "Apple SD Gothic Neo", sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.7;
  }

  header {
    background: var(--main);
    color: #ffffff;
    text-align: center;
    padding: 56px 20px;
  }
  header h1 { margin: 0 0 12px; font-size: 2.2rem; }
  header p  { margin: 0; font-size: 1.1rem; }

  main {
    max-width: 640px;
    margin: 0 auto;
    padding: 32px 20px 56px;
  }

  .card {
    background: var(--soft);
    border-radius: 14px;
    padding: 20px 22px;
    margin-bottom: 16px;
  }
  .card h2 { margin: 0 0 6px; font-size: 1rem; color: var(--main); }
  .card p  { margin: 0; font-size: 1.1rem; }

  .apply { text-align: center; margin-top: 32px; }

  button {
    background: var(--main);
    color: #ffffff;
    border: none;
    border-radius: 999px;
    padding: 14px 40px;
    font-size: 1.1rem;
    font-family: inherit;
    cursor: pointer;
  }
  button:hover { background: var(--main-dark); }

  #message {
    margin-top: 18px;
    min-height: 1.7em;
    color: var(--main-dark);
    font-weight: bold;
  }

  footer {
    text-align: center;
    font-size: 0.9rem;
    padding-bottom: 32px;
    color: #6b7f70;
  }

  @media (max-width: 480px) {
    header { padding: 40px 16px; }
    header h1 { font-size: 1.8rem; }
  }
</style>
</head>
<body>

<header>
  <!-- ===== 고치는 곳 2: 모임 이름과 소개 한 줄 ===== -->
  <h1>책벌레 모임</h1>
  <p>한 달에 한 권, 편하게 이야기하는 독서 모임</p>
</header>

<main>
  <div class="card">
    <h2>이번 달 책</h2>
    <p>《달빛 도서관》</p>
  </div>

  <div class="card">
    <h2>모임 시간</h2>
    <p>매월 둘째 토요일 오후 2시</p>
  </div>

  <div class="card">
    <h2>장소</h2>
    <p>동네 작은 도서관 2층 스터디룸</p>
  </div>

  <div class="apply">
    <button type="button" id="applyBtn">신청하기</button>
    <p id="message" aria-live="polite"></p>
  </div>
</main>

<footer>
  문의: [여기에 입력]
</footer>

<script>
  var button = document.getElementById("applyBtn");
  var message = document.getElementById("message");

  button.addEventListener("click", function () {
    // ===== 고치는 곳 3: 버튼을 눌렀을 때 나오는 문구 =====
    message.textContent = "신청 방법은 곧 안내드릴게요";
  });
</script>

</body>
</html>
```

## 2. 저장하고 여는 법

1. 윈도우에서 **메모장**을 엽니다.
2. 위 코드 상자 안의 내용을 전부 복사해서 메모장에 붙여 넣습니다. (`<!DOCTYPE html>`부터 `</html>`까지입니다.)
3. 메뉴에서 **파일 → 다른 이름으로 저장**을 누릅니다.
4. 저장할 위치(예: 바탕화면)를 고릅니다.
5. **파일 이름**에 `index.html`이라고 씁니다.
6. **파일 형식**을 **모든 파일**로 바꿉니다. 이걸 바꾸지 않으면 `index.html.txt`로 저장됩니다.
7. **인코딩**을 **UTF-8**로 고르고 **저장**을 누릅니다.
8. 저장된 `index.html`을 **더블 클릭**하면 브라우저에서 열립니다.
9. 가운데 **신청하기** 버튼을 눌러, "신청 방법은 곧 안내드릴게요"가 나오는지 확인합니다.

맥을 쓴다면 TextEdit을 열고 메뉴에서 **포맷 → 일반 텍스트로 만들기**를 먼저 누릅니다. 그다음 붙여 넣고 `index.html`로 저장하면 되고, 인코딩이 UTF-8인지 확인합니다.

## 3. 글자나 색을 바꾸고 싶을 때 고칠 3곳

코드 안에 `고치는 곳 1`, `고치는 곳 2`, `고치는 곳 3`이라고 적힌 표시가 있습니다. 그 표시 바로 아래를 고치면 됩니다.

1. **색깔** (`고치는 곳 1`): 맨 위쪽 `--main: #3f7d58;` 같은 줄들입니다. `#` 뒤의 숫자와 영어 6개를 다른 색 코드로 바꾸면 페이지 전체 색이 한꺼번에 바뀝니다.
2. **모임 이름과 소개 한 줄** (`고치는 곳 2`): `<h1>`과 `<p>` 사이의 글자를 바꾸세요. 이번 달 책, 시간, 장소는 그 아래 `<div class="card">` 안의 글자를 바꾸면 됩니다.
3. **버튼을 눌렀을 때 나오는 문구** (`고치는 곳 3`): `message.textContent = "..."`에서 큰따옴표 안의 글자를 바꾸면 됩니다. 따옴표는 지우지 마세요.

## 4. 다음에 해 볼 만한 것

신청하기 버튼 위에 **이름을 적는 입력칸**을 하나 넣고, 버튼을 누르면 "OOO님, 신청 방법은 곧 안내드릴게요"처럼 이름이 들어간 문구가 나오게 해 보세요.
