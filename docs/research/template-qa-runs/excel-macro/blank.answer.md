## 1. 이해한 작업 순서

1. '재고' 시트 2행부터 아래로 훑으면서 C열(수량)이 5 이하인 줄을 찾습니다. (5도 포함, 예시의 P-103 지우개처럼요.)
2. 찾은 줄의 A~C열(상품코드, 상품명, 수량)을 '발주목록' 시트의 마지막 데이터 줄 바로 아래부터 차례로 붙여 넣습니다.
3. '발주목록' 시트 2행부터 A열(상품코드)이 같은 줄이 여러 개면 맨 위의 한 줄만 남기고 나머지는 지웁니다.

바로 코드를 쓰기 위해 아래처럼 가정했어요. 다르면 알려 주세요.
- 중복이 있으면 **위쪽(먼저 들어온) 줄**을 남깁니다.
- 수량이 비어 있거나 숫자가 아닌 줄, 상품코드가 빈 줄은 복사하지 않습니다. (빈 칸을 0으로 보지 않아요.)
- 상품코드는 앞뒤 공백을 무시하고, 대소문자는 같은 것으로 봅니다. (예: p-101과 P-101은 같은 코드)
- '발주목록'에 원래 있던 중복 줄도 같이 정리됩니다.
- 복사할 때 값만 가져옵니다. (글꼴·색 같은 서식은 복사하지 않아요.)
- '건드리면 안 되는 곳'과 '엑셀 버전' 칸은 비어 있었습니다. 그래서 "말씀하신 곳 외에는 아무것도 바꾸지 않는 코드"로, 최근 버전 기준으로 썼어요. 건드리면 안 되는 곳이 따로 있으면 알려 주세요: 확인 필요.

## 2. 지우거나 덮어쓰는 동작 경고

- **지우는 동작이 있습니다.** '발주목록' 시트에서 상품코드가 같은 줄이 여러 개면 두 번째 줄부터 A~C열 칸을 지우고 아래 줄을 위로 당깁니다. 지워진 줄의 수량·상품명은 되돌릴 수 없고, 남는 줄은 맨 위 줄이라서 더 최근 수량으로 바뀌지 않습니다.
- 덮어쓰는 동작은 없습니다. 복사는 빈 줄에만 붙입니다.
- 지우기는 A~C열만 대상이라 D열 이후에 적어 둔 내용은 위치가 바뀌지 않습니다. 단, 그 칸이 A~C열 줄과 짝이 되어 있었다면 줄이 어긋날 수 있으니 복사본에서 먼저 확인하세요.
- **반드시 원본이 아니라 복사본 파일에서 처음 실행하세요.**

## 3. VBA 코드

```vba
Option Explicit

' '재고' 시트에서 수량 5 이하 줄을 '발주목록' 시트에 복사한 뒤, 상품코드가 같은 줄을 한 줄만 남깁니다.
Sub 재고발주정리()
    Dim wsS As Worksheet, wsO As Worksheet
    Dim lastS As Long, lastO As Long, nextRow As Long
    Dim r As Long, copied As Long, removed As Long
    Dim vQty As Variant, vCode As Variant
    Dim seen As Collection
    Dim isDup() As Boolean
    Dim key As String

    On Error GoTo 오류처리

    ' 시트 찾기 (이름이 다르면 오류 안내)
    Set wsS = ThisWorkbook.Worksheets("재고")
    Set wsO = ThisWorkbook.Worksheets("발주목록")

    Application.ScreenUpdating = False

    ' ---------- 1단계: 수량 5 이하 줄 복사 ----------
    lastS = wsS.Cells(wsS.Rows.Count, "A").End(xlUp).Row
    lastO = wsO.Cells(wsO.Rows.Count, "A").End(xlUp).Row
    If lastO < 1 Then lastO = 1               ' 머리글 줄 아래부터 붙임
    nextRow = lastO + 1

    For r = 2 To lastS
        vCode = wsS.Cells(r, "A").Value
        vQty = wsS.Cells(r, "C").Value
        If Not IsError(vCode) And Not IsError(vQty) Then
            If Not IsEmpty(vQty) And Len(Trim(CStr(vCode))) > 0 Then
                If IsNumeric(vQty) Then
                    If CDbl(vQty) <= 5 Then
                        ' A~C열 값만 '발주목록' 맨 아래에 복사
                        wsO.Range("A" & nextRow & ":C" & nextRow).Value = _
                            wsS.Range("A" & r & ":C" & r).Value
                        nextRow = nextRow + 1
                        copied = copied + 1
                    End If
                End If
            End If
        End If
    Next r

    ' ---------- 2단계: 중복 상품코드 정리 (위쪽 줄 유지) ----------
    lastO = wsO.Cells(wsO.Rows.Count, "A").End(xlUp).Row
    If lastO >= 3 Then
        Set seen = New Collection
        ReDim isDup(2 To lastO)

        ' 위에서 아래로 훑으며 이미 나온 코드면 중복 표시
        For r = 2 To lastO
            vCode = wsO.Cells(r, "A").Value
            If Not IsError(vCode) Then
                key = Trim(CStr(vCode))
                If Len(key) > 0 Then
                    On Error Resume Next
                    seen.Add True, key          ' 같은 키가 있으면 오류 발생
                    If Err.Number <> 0 Then
                        isDup(r) = True
                        Err.Clear
                    End If
                    On Error GoTo 오류처리
                End If
            End If
        Next r

        ' 아래에서 위로 A~C열만 지우고 위로 당김 (줄 번호가 밀리지 않게)
        For r = lastO To 2 Step -1
            If isDup(r) Then
                wsO.Range("A" & r & ":C" & r).Delete Shift:=xlUp
                removed = removed + 1
            End If
        Next r
    End If

    Application.ScreenUpdating = True
    MsgBox "복사한 줄: " & copied & "줄" & vbCrLf & "지운 중복 줄: " & removed & "줄", vbInformation
    Exit Sub

오류처리:
    Application.ScreenUpdating = True
    MsgBox "작업 중 문제가 생겼습니다. 시트 이름('재고', '발주목록')을 확인해 주세요." & vbCrLf & _
           "오류 내용: " & Err.Description, vbExclamation
End Sub
```

## 4. 넣고 실행하는 방법

처음에는 **원본이 아니라 복사본 파일**로 하세요.

1. 엑셀 파일을 복사해서 복사본을 엽니다. 이 복사본에서만 작업하세요.
2. **개발 도구 탭 켜기**: 엑셀 위쪽 메뉴의 [파일] → [옵션] → [리본 사용자 지정]으로 갑니다. 오른쪽 목록에서 **개발 도구**에 체크하고 [확인]을 누릅니다. (맥은 [Excel] → [환경설정] → [리본 및 도구 모음])
3. 개발 도구 탭의 **Visual Basic** 버튼을 누릅니다. (단축키: Alt + F11)
4. 열린 창 위쪽 메뉴에서 [삽입] → **모듈**을 누릅니다.
5. 오른쪽에 빈 흰 창이 생깁니다. 위 코드를 전부 복사해서 붙여 넣습니다.
6. 창을 닫고 엑셀로 돌아옵니다.
7. **실행하기**: 개발 도구 탭의 **매크로**를 누르고, `재고발주정리`를 고른 뒤 [실행]을 누릅니다. (단축키: Alt + F8)
8. 끝나면 복사한 줄 수와 지운 중복 줄 수가 창으로 나옵니다. '발주목록' 시트를 열어 결과를 확인하세요.
9. **저장하기**: [파일] → [다른 이름으로 저장]에서 파일 형식을 **"Excel 매크로 사용 통합 문서(*.xlsm)"**로 고르고 저장합니다. 일반 .xlsx로 저장하면 매크로가 사라집니다.
10. 결과가 맞으면 같은 방법으로 원본 파일에도 넣어 쓰세요. 원본 파일도 .xlsm으로 저장해야 합니다.

참고:
- 파일을 열 때 "매크로를 사용할 수 없음"이라는 노란 알림이 뜨면 [콘텐츠 사용]을 누르세요.
- **웹에서 쓰는 엑셀(Excel 온라인)에서는 VBA를 쓸 수 없습니다.** PC나 맥에 설치된 엑셀 프로그램에서 열어야 합니다. 웹 엑셀은 VBA 대신 Office 스크립트라는 다른 방식이 필요해요.
- 엑셀 버전에 따라 달라질 수 있는 부분: 개발 도구 메뉴 위치와 이름(맥은 위처럼 조금 다름), 보안 알림 문구 정도입니다. 코드는 Excel 2010 이후 Windows와 맥 모두에서 쓰이는 기능만 사용했어요. 엑셀 버전은 확인 필요.

## 5. 이 매크로가 바꾸는 범위

- '재고' 시트: 읽기만 하고 바꾸지 않습니다.
- '발주목록' 시트: A~C열의 맨 아래 빈 줄에 복사한 줄이 추가되고, A~C열에서 상품코드가 겹치는 두 번째 이후 줄이 지워집니다. 다른 시트와 D열 이후는 건드리지 않습니다.
