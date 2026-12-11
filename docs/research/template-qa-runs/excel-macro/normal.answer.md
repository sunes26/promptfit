## 1. 제가 이해한 작업 순서

1. '재고' 시트 2행부터 아래로 훑으면서 C열(수량)이 5 이하인 줄을 찾습니다. (수량이 비어 있거나 숫자가 아닌 줄은 제외합니다.)
2. 찾은 줄의 A~C열(상품코드, 상품명, 수량) 값을 '발주목록' 시트 A~C열의 맨 아래 빈 줄부터 차례로 붙여 넣습니다. '재고' 시트는 읽기만 합니다.
3. '발주목록' 시트 2행부터 아래로 훑으면서 A열(상품코드)이 같은 줄이 여러 개면 맨 위의 한 줄만 남기고 나머지는 지웁니다.

질문 없이 진행하되, 아래 두 가지는 제가 정한 방식입니다.
- 'D열 메모는 건드리지 않는다'는 조건 때문에 중복 줄을 줄 전체 삭제하지 않고, 그 줄의 A~C열 내용만 비웁니다. 줄 전체를 지우면 D열 메모도 같이 사라지기 때문입니다. 그래서 중복을 지운 자리에는 빈 줄이 남을 수 있습니다.
- 같은 상품코드가 여러 개면 위에 있는 줄(먼저 들어간 줄)을 남깁니다.

## 2. 경고

**지우는 동작이 있습니다.** '발주목록' 시트에서 상품코드가 중복된 줄(맨 위 한 줄 제외)의 A~C열 내용이 지워지고, 되돌리기(Ctrl+Z)가 되지 않습니다. 매크로로 한 작업은 되돌리기 목록에 남지 않기 때문입니다. 반드시 **복사본 파일에서 먼저 실행**하세요. 덮어쓰는 동작은 없습니다. 새 줄은 항상 맨 아래 빈 줄에 붙습니다.

## 3. VBA 코드

```vba
Option Explicit

Sub 재고발주정리()
    Dim wsS As Worksheet   ' 재고 시트 (읽기만)
    Dim wsO As Worksheet   ' 발주목록 시트
    Dim lastS As Long, lastO As Long
    Dim i As Long, nextRow As Long
    Dim copied As Long, removed As Long
    Dim v As Variant
    Dim key As String
    Dim seen As Object

    On Error GoTo 오류

    ' 시트 찾기 (없으면 오류 안내로 이동)
    Set wsS = ThisWorkbook.Worksheets("재고")
    Set wsO = ThisWorkbook.Worksheets("발주목록")

    Application.ScreenUpdating = False

    ' ---------- 1단계: 수량 5 이하 줄을 발주목록 맨 아래에 복사 ----------
    lastS = wsS.Cells(wsS.Rows.Count, "A").End(xlUp).Row
    lastO = wsO.Cells(wsO.Rows.Count, "A").End(xlUp).Row
    If lastO < 1 Then lastO = 1          ' 머리글 줄 아래부터 쓰기
    nextRow = lastO + 1

    For i = 2 To lastS
        v = wsS.Cells(i, "C").Value
        ' 수량이 비어 있지 않고 숫자이며 5 이하, 상품코드가 있는 줄만
        If Len(Trim(CStr(wsS.Cells(i, "A").Value))) > 0 _
           And Not IsEmpty(v) And Len(Trim(CStr(v))) > 0 Then
            If IsNumeric(v) Then
                If CDbl(v) <= 5 Then
                    ' A~C열 값만 복사 (D열은 쓰지 않음)
                    wsO.Cells(nextRow, "A").Resize(1, 3).Value = _
                        wsS.Cells(i, "A").Resize(1, 3).Value
                    nextRow = nextRow + 1
                    copied = copied + 1
                End If
            End If
        End If
    Next i

    ' ---------- 2단계: 발주목록에서 상품코드 중복 줄 정리 ----------
    Set seen = CreateObject("Scripting.Dictionary")
    seen.CompareMode = vbTextCompare     ' 대소문자 구분 안 함

    lastO = wsO.Cells(wsO.Rows.Count, "A").End(xlUp).Row
    For i = 2 To lastO
        key = Trim(CStr(wsO.Cells(i, "A").Value))
        If Len(key) > 0 Then
            If seen.Exists(key) Then
                ' 이미 나온 코드면 A~C열 내용만 비움 (D열 메모는 그대로)
                wsO.Cells(i, "A").Resize(1, 3).ClearContents
                removed = removed + 1
            Else
                seen.Add key, i
            End If
        End If
    Next i

    Application.ScreenUpdating = True
    MsgBox "완료" & vbCrLf & _
           "복사한 줄: " & copied & "줄" & vbCrLf & _
           "중복으로 지운 줄: " & removed & "줄", vbInformation
    Exit Sub

오류:
    Application.ScreenUpdating = True
    MsgBox "오류가 났습니다. '재고', '발주목록' 시트 이름이 맞는지 확인해 주세요." & _
           vbCrLf & Err.Description, vbExclamation
End Sub
```

## 4. 넣고 실행하는 방법

**먼저 확인할 것**
- 이 방법은 컴퓨터(Windows)용 Excel 2019에서 됩니다. 웹 브라우저에서 쓰는 Excel(Excel 온라인)은 VBA를 쓸 수 없으니 컴퓨터에 설치된 엑셀로 여세요. 맥용 엑셀은 이 코드의 중복 확인 부분(Scripting.Dictionary)이 동작하지 않을 수 있습니다.
- **원본 파일은 건드리지 말고, 파일을 복사해서 복사본으로 먼저 해 보세요.** (파일 복사 후 이름에 '복사본'을 붙이면 됩니다.)

**순서**
1. 복사본 엑셀 파일을 엽니다.
2. 리본 메뉴에서 **파일 → 옵션 → 리본 사용자 지정**으로 들어갑니다. 오른쪽 목록에서 **개발 도구**에 체크하고 **확인**을 누르면 위쪽에 '개발 도구' 탭이 생깁니다.
3. **개발 도구** 탭의 **Visual Basic**을 누릅니다. (단축키 Alt+F11)
4. 새로 열린 창의 위쪽 메뉴에서 **삽입 → 모듈**을 누릅니다. 오른쪽에 하얀 빈 창이 생깁니다.
5. 위 3번의 코드를 전부 복사해서 그 빈 창에 붙여 넣습니다.
6. 창을 닫습니다. (오른쪽 위 X)
7. 엑셀로 돌아와 **개발 도구 → 매크로**를 누르고 **재고발주정리**를 선택한 뒤 **실행**을 누릅니다. (단축키 Alt+F8)
8. "완료" 창에 복사한 줄 수와 지운 줄 수가 나오면 '발주목록' 시트를 확인합니다.
9. 결과가 맞으면 **파일 → 다른 이름으로 저장**을 누르고 파일 형식을 **"Excel 매크로 사용 통합 문서(*.xlsm)"**로 골라 저장합니다. 일반 .xlsx로 저장하면 매크로가 사라집니다.
10. 문제가 없으면 원본 파일에도 같은 방법으로 코드를 넣고 사용하세요. 매크로 보안 경고가 뜨면 **콘텐츠 사용**을 누르세요.

## 5. 이 매크로가 바꾸는 범위

- '발주목록' 시트의 A~C열만 바뀝니다. A~C열에 새 줄을 맨 아래에 추가하고, 상품코드가 중복된 줄(2행부터, 맨 위 줄 제외)의 A~C열 내용을 지웁니다.
- '재고' 시트 전체와 '발주목록' 시트 D열 메모는 바꾸지 않습니다. (읽기만 하거나 건드리지 않습니다.)
