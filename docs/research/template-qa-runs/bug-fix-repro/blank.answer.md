언어·도구(코드로 짐작): React 함수형 컴포넌트(JavaScript, JSX). 상태는 부모가 들고 있고 `items`와 `setItems`를 props로 받는 구조예요.

바로 고치지 않고, 요청하신 순서대로 먼저 정리했어요. 아래 질문에 답해 주시면 그 뒤에 코드를 고칠게요.

## 1. 제가 하고 있는 가정

- 수량 입력칸(`<input type="number">`)이 수량을 바꾸는 유일한 경로예요. "+/-" 버튼이나 다른 수정 경로는 없다고 봐요.
- `items`는 부모가 관리하는 배열이고, `setItems`로 새 배열을 넘기면 화면이 다시 그려져요.
- 수량이 0이 되면 상품을 "삭제"하는 게 맞는 동작이에요. 수량 0을 허용하되 목록에서만 숨기는 방식은 아니라고 봐요.
- 각 상품의 `id`는 고유해요.
- 서버나 localStorage에 장바구니를 따로 저장하지 않고, 이 컴포넌트가 보는 `items`가 유일한 원본이에요.
- 지금 코드에는 수량이 0일 때 항목을 걸러내는 곳이 없어요. 부모 컴포넌트도 그런 처리를 하지 않는다고 봐요.

## 2. 고치기 전에 확인할 질문 (3개)

1. **재현 순서**가 `[재현 순서]`로 비어 있어요. 수량을 0으로 만드는 방법이 어떤 건가요?
   - 칸에 `0`을 직접 입력하나요?
   - 칸을 지워서 비우나요?
   - 화살표(▼)로 내리나요?
   - 이 질문이 중요한 이유가 있어요. 칸을 비우면 `Number("")`이 `0`이 돼요. 지금 코드를 단순히 "0이면 삭제"로 고치면, `1`을 지우고 `5`를 치려는 순간 상품이 사라져요. 이 경우에도 삭제해도 되나요, 아니면 "비어 있음"은 따로 다뤄야 하나요?
2. **쓰는 언어·도구**도 `[쓰는 언어·도구]`로 비어 있어요. 테스트 도구는 Jest나 Vitest에 React Testing Library를 쓰나요? 아직 테스트 환경이 없다면, 테스트 없이 손으로 확인하는 방법만 안내할까요?
3. 수량이 0이 될 때 **확인 없이 바로 삭제**해도 되나요? 실수로 지우는 걸 막으려면 "삭제할까요?" 확인창이나 최소 수량 1 제한이 더 나을 수 있어요. 어느 쪽을 원하세요?

## 3. 버그를 다시 일으키는 방법 (테스트 먼저)

질문 2의 답에 따라 달라질 수 있어서, Jest/Vitest + React Testing Library를 쓴다고 가정하고 쓴 초안이에요. 지금 코드에서는 **실패**하고, 고친 뒤에는 **통과**해야 해요.

```jsx
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import Cart from "./Cart";

function Wrapper() {
  const [items, setItems] = useState([
    { id: 1, name: "사과", price: 1000, qty: 2 },
    { id: 2, name: "배", price: 2000, qty: 1 },
  ]);
  return <Cart items={items} setItems={setItems} />;
}

test("수량을 0으로 바꾸면 해당 상품이 목록에서 사라진다", () => {
  render(<Wrapper />);

  const appleInput = screen.getAllByRole("spinbutton")[0];
  fireEvent.change(appleInput, { target: { value: "0" } });

  expect(screen.queryByText(/사과/)).not.toBeInTheDocument(); // 지금은 실패
  expect(screen.getByText(/배/)).toBeInTheDocument();         // 다른 상품은 유지
  expect(screen.getByText("합계: 2000원")).toBeInTheDocument();
});
```

테스트를 쓸 수 없으면 손으로도 재현할 수 있어요. 상품을 담고 수량 칸을 `0`으로 바꿔 보세요. 상품이 목록에 남고 합계가 `0원`이 되면 재현된 거예요.

## 4. 원인 (한두 줄)

`updateQty`는 수량만 바꿔서 `map`으로 새 배열을 만들 뿐이에요. 수량이 0인 항목을 걸러 내는 `filter`가 없어서, 수량 0인 상품이 그대로 배열에 남아요.

## 5. 고칠 부분 (질문 답변 뒤 적용)

바꿀 곳은 `updateQty` 한 군데뿐이고, 이름 바꾸기나 다른 정리는 하지 않아요. 질문 1에서 "0 입력과 칸 비우기를 똑같이 삭제로 처리해도 된다"고 하시면 이렇게 바꿀 거예요.

```jsx
const updateQty = (id, qty) => {
  const next = Number(qty);
  setItems(
    items
      .map(item => (item.id === id ? { ...item, qty: next } : item))
      .filter(item => item.qty > 0)
  );
};
```

칸을 비운 상태는 삭제하지 않고 그냥 두기를 원하시면 `qty === ""`일 때는 상태를 바꾸지 않는 분기를 하나 더 넣을 거예요. 0 이하이거나 숫자가 아닌 값(`NaN`)도 같이 걸러져요. 정확한 모양은 질문 1과 3의 답에 따라 정할게요.

## 6. 고친 뒤 확인하는 방법

- 테스트를 돌려요(`npx jest Cart` 또는 `npx vitest Cart`). 위 테스트가 통과해야 해요.
- 화면에서 직접 확인해요. 수량을 `0`으로 바꾸면 그 상품이 목록에서 사라지고, 합계에서도 그 금액이 빠져요. 다른 상품은 그대로여야 해요.
- 수량을 2에서 3으로 바꾸면 이전처럼 정상 동작하고, 합계가 맞게 바뀌는지도 확인해요.
- 마지막 상품을 0으로 만들면 빈 목록과 `합계: 0원`이 보여요.
- 질문 1에서 칸 비우기를 어떻게 정하느냐에 따라, 칸을 지웠다가 새 숫자를 치는 경우도 확인해요.
