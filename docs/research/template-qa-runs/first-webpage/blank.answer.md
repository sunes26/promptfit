## 1. 완성 코드

아래 코드를 처음부터 끝까지 통째로 복사하세요. 외부 파일이나 링크 없이 파일 하나로 열리고, 휴대폰 화면에도 맞춰집니다. "분위기·색"과 "넣고 싶은 기능" 칸이 비어 있어서, 밝고 단순한 모양에 글과 그림 자리만 있는 페이지로 만들었습니다.

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>책벌레 모임</title>
  <style>
    /* 색은 여기서 한 번에 바꿀 수 있어요 */
    :root {
      --배경색: #fffdf8;
      --강조색: #3b82c4;
      --글자색: #2b2b2b;
      --카드색: #ffffff;
      --연한선: #e6e2d8;
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      font-family: "Malgun Gothic", "Apple SD Gothic Neo", sans-serif;
      background: var(--배경색);
      color: var(--글자색);
      line-height: 1.7;
    }

    .wrap {
      max-width: 640px;
      margin: 0 auto;
      padding: 32px 20px 48px;
    }

    header { text-align: center; margin-bottom: 28px; }

    h1 {
      font-size: 2rem;
      margin: 0 0 8px;
      color: var(--강조색);
    }

    .한줄소개 { font-size: 1.1rem; margin: 0; }

    .그림자리 {
      height: 180px;
      margin: 0 0 24px;
      border: 2px dashed var(--연한선);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #999;
      font-size: 0.95rem;
      text-align: center;
      padding: 8px;
    }

    .카드 {
      background: var(--카드색);
      border: 1px solid var(--연한선);
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 16px;
    }

    .카드 h2 {
      font-size: 1.1rem;
      margin: 0 0 8px;
      color: var(--강조색);
    }

    .카드 p { margin: 0; }

    footer {
      text-align: center;
      font-size: 0.85rem;
      color: #888;
      margin-top: 28px;
    }

    @media (max-width: 480px) {
      h1 { font-size: 1.6rem; }
      .그림자리 { height: 140px; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>책벌레 모임</h1>
      <p class="한줄소개">한 달에 한 권, 편하게 이야기하는 독서 모임</p>
    </header>

    <!-- 사진을 넣고 싶을 때: 이 줄 전체를 <img src="사진파일이름.jpg" alt="모임 사진" style="width:100%;border-radius:12px;"> 로 바꾸세요 -->
    <div class="그림자리">여기에 모임 사진이나 그림을 넣을 수 있어요</div>

    <section class="카드">
      <h2>이번 달 책</h2>
      <p>《달빛 도서관》</p>
    </section>

    <section class="카드">
      <h2>모임 시간</h2>
      <p>매월 둘째 토요일 오후 2시</p>
    </section>

    <section class="카드">
      <h2>장소</h2>
      <p>동네 작은 도서관 2층 스터디룸</p>
    </section>

    <section class="카드">
      <h2>참가 문의</h2>
      <p>[여기에 입력]</p>
    </section>

    <footer>책벌레 모임</footer>
  </div>

  <script>
    // 지금은 움직이는 기능이 없어요.
    // 나중에 기능을 넣고 싶을 때 이 자리에 자바스크립트를 쓰면 됩니다.
  </script>
</body>
</html>
```

## 2. 저장하고 여는 법

1. 윈도우 시작 메뉴에서 "메모장"을 검색해서 엽니다.
2. 위 코드를 처음부터 끝까지 복사해서 메모장에 붙여 넣습니다.
3. 메뉴에서 "파일" > "다른 이름으로 저장"을 누릅니다.
4. 저장할 폴더(예: 바탕화면)를 고릅니다.
5. "파일 이름" 칸에 `index.html`이라고 씁니다.
6. "파일 형식"을 "모든 파일"로 바꿉니다. 이걸 안 바꾸면 `index.html.txt`로 저장됩니다.
7. "인코딩"을 "UTF-8"로 고릅니다.
8. "저장"을 누릅니다.
9. 저장된 `index.html`을 더블 클릭하면 인터넷 브라우저에서 페이지가 열립니다.

맥을 쓴다면 "텍스트 편집기"를 열고 메뉴의 "포맷" > "일반 텍스트로 만들기"를 먼저 누른 뒤, 붙여 넣고 `index.html`로 저장하세요.

## 3. 글자나 색을 바꾸고 싶을 때 고칠 3곳

1. 색 전체: 코드 위쪽 `:root { ... }` 안의 `--강조색: #3b82c4;` 같은 줄에서 `#` 뒤의 색 번호를 바꿉니다. 제목과 소제목 색이 한 번에 바뀝니다.
2. 모임 이름과 소개 글: `<header>` 안의 `<h1>책벌레 모임</h1>`과 `<p class="한줄소개">...</p>`에서 글자만 고칩니다.
3. 시간, 장소, 책 이름과 비워 둔 칸: `<section class="카드">` 안의 `<p>...</p>` 글을 고칩니다. "참가 문의"의 `[여기에 입력]`도 여기서 채우면 됩니다.

## 4. 다음에 해 볼 만한 것

점선 상자로 비워 둔 "그림 자리"에 모임 사진을 넣어 보세요. `index.html`과 같은 폴더에 사진 파일을 두고, 코드 안의 안내 주석대로 `<img src="사진파일이름.jpg">`로 바꾸면 됩니다.
