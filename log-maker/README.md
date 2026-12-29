# Chat log

AI 채팅(RP) 로그에서 이름과 그 뒤에 붙은 대사만 말풍선으로 뽑아, 고른 디자인의 티스토리 게시물용 HTML을 만들어 주는 페이지. 빌드가 필요 없고, 로그와 사진은 브라우저 밖으로 나가지 않는다.

- `parse.js`: 로그 읽기. `[이름 | 23:24]`, `이름: 내용`, 직접 적어 둔 이름, 카카오톡 내보내기, 디스코드 복사. 이름이 없는 줄은 버린다
- `test.mjs`: 읽기 검사(`node log-maker/test.mjs`)
- `designs.js`: 디자인 여섯 가지(고리, 큰 글자, 넝쿨, 만화, 옛날 창, 음성). 스타일을 모두 각 태그의 `style`에 쓰고 필기체와 선은 SVG 배경으로 넣어서, 스킨이나 글꼴이 없어도 모양이 유지된다
- `maker.js`, `maker.css`, `index.html`: 화면
- `vendor/`: opentype.js(MIT), Ballet 글꼴(OFL)
