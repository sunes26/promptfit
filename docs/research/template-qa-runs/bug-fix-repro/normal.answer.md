## 1. 내가 하고 있는 가정

- `items`와 `setItems`는 부모가 `useState`로 내려주는 값이고, 목록의 단일 출처는 `items`다.
- "수량 0"은 입력칸에 `0`을 넣은 경우를 말한다. 음수는 이번 버그 범위 밖이지만, 0과 같이 처리해도 되는 값으로 본다.
- 입력칸을 지우면 문자열이 빈 값이 된다. 사용자가 새 숫자를 치려고 지운 상태일 수 있으니 이때는 상품을 지우지 않는다.
- 수량 0일 때 확인창 같은 별도 동작은 필요 없고, 곧바로 목록에서 빠지면 된다.
- 합계는 `items`에서 계산하므로, 상품이 빠지면 합계도 자동으로 맞는다.

## 2. 추가 질문

재현 순서와 언어·도구가 모두 채워져 있어서 물어볼 것은 없다. 위 가정이 틀렸다면 알려줘. 특히 3번 가정(입력칸을 비웠을 때)이 다르면 수정 방향이 달라진다.

## 3. 재현 방법과 먼저 쓰는 테스트

부모 상태를 흉내 내는 래퍼로 `Cart`를 렌더링하고, 수량 입력칸에 0을 넣은 뒤 상품이 남아 있는지 확인한다. 현재 코드에서는 상품이 남아 있어서 실패하고, 고친 뒤에는 통과한다.

```jsx
// Cart.test.jsx
import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Cart from './Cart';

function CartWithState() {
  const [items, setItems] = useState([
    { id: 1, name: '사과', price: 1000, qty: 1 },
  ]);
  return <Cart items={items} setItems={setItems} />;
}

test('수량을 0으로 바꾸면 상품이 목록에서 사라진다', () => {
  render(<CartWithState />);
  expect(screen.getByText(/사과/)).toBeInTheDocument();

  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '0' } });

  expect(screen.queryByText(/사과/)).not.toBeInTheDocument();
  expect(screen.getByText('합계: 0원')).toBeInTheDocument();
});

test('입력칸을 비워도 상품은 남아 있다', () => {
  render(<CartWithState />);

  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '' } });

  expect(screen.getByText(/사과/)).toBeInTheDocument();
});
```

첫 번째 테스트는 고치기 전에는 `사과`가 그대로 남아 있어 실패한다. 두 번째 테스트는 고친 뒤에도 통과해야 하며, 고치면서 입력칸 지우기 동작이 바뀌지 않았는지 지켜 주는 용도다.

`toBeInTheDocument`를 쓰려면 `@testing-library/jest-dom`이 설정되어 있어야 한다.

## 4. 원인

`updateQty`는 수량이 0이어도 `map`으로 `qty`만 0으로 바꿔서 그 상품을 배열에 그대로 둔다. 수량 0을 "삭제"로 처리하는 코드가 없어서, 목록에 0개짜리 줄이 남고 합계만 0원이 된다.

## 5. 수정

`updateQty` 안만 바꾼다.

```jsx
const updateQty = (id, qty) => {
  const nextQty = Number(qty);
  if (qty !== '' && nextQty <= 0) {
    setItems(items.filter(item => item.id !== id));
    return;
  }
  setItems(items.map(item =>
    item.id === id ? { ...item, qty: nextQty } : item
  ));
};
```

- 입력값이 비어 있지 않고 0 이하이면 그 상품을 `filter`로 뺀다.
- 입력칸이 빈 문자열일 때는 기존 동작(수량 0으로 두기)을 그대로 유지한다.
- 다른 코드는 건드리지 않았다.

## 6. 고친 뒤 확인하는 방법

- 테스트: `npx jest Cart.test.jsx`를 실행한다. 두 테스트가 모두 통과하면 된다.
- 직접 확인:
  1. 상품 하나를 담고 장바구니 화면을 연다.
  2. 수량 입력칸에 `0`을 입력한다. 그 상품 줄이 바로 사라지고 합계가 `0원`이 되면 된다.
  3. 상품이 둘 이상일 때 하나만 0으로 바꾸면, 나머지 상품은 남고 합계는 남은 상품 값으로 바뀌는지 본다.
  4. 수량 입력칸을 지웠을 때 상품이 사라지지 않는지 본다.

참고로 이 방식은 수량이 0이 된 순간 상품이 바로 빠지기 때문에, `12`를 `0`으로 고치려다 `0`을 먼저 입력하는 식의 조작에서도 즉시 삭제된다. 실수로 지워지는 게 걱정되면 삭제 전에 확인을 받는 방식을 따로 정해야 한다.
