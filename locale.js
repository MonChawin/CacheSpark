const names={th:'ไทย',en:'English',zh:'简体中文',ja:'日本語',ko:'한국어',es:'Español'}
const storageKey='cachespark.language'
const chosen=localStorage.getItem(storageKey)||navigator.language.split('-')[0]
export const lang=Object.hasOwn(names,chosen)?chosen:'en'
const column=Object.keys(names).indexOf(lang)
const strings=new Map(`ค้นหาโน้ตใน Brain นี้|Search this Brain|搜索笔记|ノートを検索|노트 검색|Buscar notas
โปรแกรมและโมเดล|Apps and models|应用和模型|アプリとモデル|앱 및 모델|Apps y modelos
ไม่ระบุรุ่น|Model not reported|未提供模型|モデル未指定|모델 미지정|Modelo sin especificar
แยกตามโมเดล|By model|按模型|モデル別|모델별|Por modelo
แยกตามโปรแกรม|By app|按应用|アプリ別|앱별|Por aplicación
ค้นหาโมเดล|Find a model|查找模型|モデルを検索|모델 검색|Buscar modelo
ไม่พบข้อมูล|No matching data|无匹配数据|該当なし|일치하는 데이터 없음|Sin resultados
ตรวจคิวและรอคำตอบในเครื่อง…|Checking availability and waiting for a local answer…|正在检查状态并等待本地回答…|空き状況を確認して回答を待っています…|상태 확인 및 로컬 응답 대기 중…|Comprobando disponibilidad y esperando una respuesta local…
ครบจำนวนโทเคนก่อนตอบ ลองถามสั้นลง|Token limit reached before answering. Try a shorter question.|回答前已达令牌限制，请缩短问题。|回答前に上限に達しました。質問を短くしてください。|답변 전 토큰 한도 도달. 질문을 줄여 주세요.|Límite de tokens alcanzado. Prueba una pregunta más corta.
โมเดลไม่ได้ส่งคำตอบ|No final answer from the model|模型未返回答案|モデルから回答がありません|모델 답변 없음|El modelo no dio una respuesta
หมดเวลารอคำตอบ|Timed out waiting for a reply|等待回答超时|回答待ちがタイムアウトしました|응답 시간 초과|Tiempo de espera agotado
คำขอถูกปฏิเสธ|Request rejected|请求被拒绝|リクエストが拒否されました|요청 거부됨|Solicitud rechazada
คำตอบถูกตัดเมื่อครบจำนวนโทเคน|Partial answer · token limit reached|回答已截断 · 达到令牌限制|上限により回答が途中で終了しました|토큰 한도로 답변이 잘렸습니다|Respuesta parcial · límite de tokens
ดูเส้นทางการอ่าน|Replay read paths|回放读取路径|読み取り経路を再生|읽기 경로 재생|Reproducir rutas de lectura
พร้อม · ยังไม่มีการอ่าน|Ready · no reads yet|已就绪 · 未读取|準備完了 · 未読|준비됨 · 읽기 전|Listo · sin lecturas
ติดตั้งแล้ว · ยังไม่มีการอ่าน|Installed · no reads yet|已安装 · 未读取|インストール済み · 未読|설치됨 · 읽기 전|Instalado · sin lecturas
ถามโมเดลในเครื่อง|Ask local model|询问本地模型|ローカルモデルに質問|로컬 모델에 질문|Preguntar al modelo local
ส่งคำถามและข้อความที่คัดจาก Brain นี้ไปยัง Magnitude ในเครื่องเมื่อกดถามเท่านั้น|Only when you ask, this question and selected Brain excerpts go to local Magnitude.|仅在提问时向本地 Magnitude 发送问题和片段。|質問時のみ質問と抜粋をローカルの Magnitude に送ります。|질문할 때만 로컬 Magnitude에 질문과 발췌문을 보냅니다.|Solo al preguntar se envían la consulta y los extractos a Magnitude local.
รีเฟรชโมเดล|Refresh models|刷新模型|モデルを更新|모델 새로고침|Actualizar modelos
เปิดสิทธิ์อ่านใน MCP|Manage read access in MCP|管理 MCP 读取权限|MCP の読み取り権限|MCP 읽기 권한|Permiso de lectura en MCP
โหลดโมเดลใน Magnitude แล้วรีเฟรช|Load a model in Magnitude and refresh|在 Magnitude 加载模型并刷新|Magnitude でモデルを読み込み更新|Magnitude에서 모델 로드 후 새로고침|Carga un modelo en Magnitude y actualiza
เครื่องไม่ว่างหรือยืนยันสถานะไม่ได้ · ไม่ส่งงาน|Busy or idle check unavailable · not sent|忙碌或状态未知 · 未发送|使用中または状態不明 · 未送信|사용 중 또는 상태 불명 · 전송 안 됨|Ocupado o estado desconocido · no enviado
เปิด สร้าง หรือสลับ Brain|Open, create or switch Brains|打开、新建或切换 Brain|Brain を開く・作成・切替|Brain 열기, 만들기, 전환|Abrir, crear o cambiar de Brain
สิทธิ์ AI และ MCP|AI and MCP access|AI 和 MCP 权限|AI と MCP の権限|AI 및 MCP 권한|Permisos de IA y MCP
ปรับแต่ง|Appearance|外观|外観|화면 설정|Apariencia
ภาษา|Language|语言|言語|언어|Idioma
เชื่อมต่อ…|Connecting…|连接中…|接続中…|연결 중…|Conectando…
ประวัติกิจกรรม|Activity history|活动记录|履歴|활동 기록|Historial
เต็มหน้าจอ|Full screen|全屏|全画面|전체 화면|Pantalla completa
เฉพาะจุด|Focus|聚焦|フォーカス|집중|Enfoque
ทั้ง Brain|Whole Brain|全部|全体|전체|Todo
โฟลเดอร์|Folders|文件夹|フォルダー|폴더|Carpetas
กลุ่มความรู้|Topics|主题|トピック|주제|Temas
คัดบริบท|Get context|提取上下文|文脈を抽出|문맥 추출|Contexto
เส้นความหมาย|Semantic links|语义关联|意味の関連|의미 연결|Enlaces semánticos
เส้น AI|AI links|AI 关联|AI リンク|AI 연결|Enlaces IA
สรุปสะสม|Cards|卡片|カード|카드|Fichas
เชื่อมโปรเจกต์นี้ไหม?|Connect this project?|连接此项目？|このプロジェクトを接続しますか？|이 프로젝트를 연결할까요?|¿Conectar este proyecto?
สร้างหรือใช้ .cachespark ในโฟลเดอร์นี้ อนุญาตให้ Codex ค้นโน้ตและความจำแบบอ่านอย่างเดียว ข้อความที่ค้นพบอาจส่งถึงผู้ให้บริการ AI|Create or reuse .cachespark here. Allow Codex to search notes and memories read-only. Excerpts may reach your AI provider.|创建或使用 .cachespark，允许 Codex 只读搜索笔记和记忆。片段可能发送给 AI 提供商。|.cachespark を作成または再利用し、Codex にノートと記憶の読み取りを許可します。抜粋は AI 提供元に送信される場合があります。|.cachespark를 만들거나 재사용하고 Codex에 메모와 기억 읽기를 허용합니다. 발췌문이 AI 제공업체로 전송될 수 있습니다.|Crea o reutiliza .cachespark y permite a Codex consultar notas y memorias en modo lectura. Tu proveedor de IA podría recibir fragmentos.
เชื่อมโปรเจกต์|Connect project|连接项目|プロジェクトを接続|프로젝트 연결|Conectar proyecto
ยกเลิก|Cancel|取消|キャンセル|취소|Cancelar
ยกเลิกการเชื่อม|Disconnect plugin|断开插件|プラグインを切断|플러그인 연결 해제|Desconectar plugin
เชื่อมแล้ว · ใช้ได้จากแชตโปรเจกต์นี้|Connected · Ready in this project's chat|已连接 · 可在项目聊天中使用|接続完了 · チャットで利用できます|연결됨 · 채팅에서 사용 가능|Conectado · Disponible en el chat del proyecto
ลิงก์หมดอายุ กรุณาขอลิงก์ใหม่|Link expired. Request a new link.|链接已过期，请重试|リンクの期限切れです。再度取得してください|링크 만료 · 다시 요청하세요|El enlace ha caducado. Solicita otro.
ให้ Codex ค้นเมื่ออยู่ในโปรเจกต์นี้ แม้เปิดกราฟอื่นอยู่ การยกเลิกที่นี่ไม่ปิด MCP ที่ตั้งค่าเอง|Let Codex read this Brain from its project even when another graph is open. Disconnecting here does not turn off manual MCP access.|即使查看其他图谱也可在此项目中读取。断开插件不会关闭手动 MCP。|別のグラフを表示中もこのプロジェクトから検索できます。切断しても手動 MCP は残ります。|다른 그래프를 보면서도 이 프로젝트에서 검색합니다. 연결 해제 시 수동 MCP는 유지됩니다.|Consulta este proyecto aunque veas otro grafo. Desconectar no desactiva el MCP manual.
ดูผลทดสอบ|View results|查看结果|結果を表示|결과 보기|Ver resultados
โทเคน|Tokens|词元|トークン|토큰|Tokens
รอการอ่าน|Waiting for a read|等待读取|読み取り待ち|읽기 대기 중|Sin lecturas
ปิด|Close|关闭|閉じる|닫기|Cerrar
เลือก Brain|Choose a Brain|选择 Brain|Brain を選択|Brain 선택|Elige un Brain
ใช้ Brain นี้ต่อ →|Continue here →|继续使用 →|このまま使う →|계속 사용 →|Continuar aquí →
กลับไปที่ Brain เริ่มต้น|Return to the initial Brain|返回初始 Brain|最初の Brain に戻る|첫 Brain으로 돌아가기|Volver al Brain inicial
เปิด Brain จากโฟลเดอร์|Open a folder as a Brain|打开本地文件夹|フォルダーから開く|폴더에서 열기|Abrir una carpeta como Brain
เลือกโฟลเดอร์ที่เก็บไฟล์ Markdown / HTML (.md, .html, .htm) ในเครื่อง|Choose a local folder containing Markdown / HTML (.md, .html, .htm) files|选择包含 Markdown / HTML (.md, .html, .htm) 的本地文件夹|Markdown / HTML (.md, .html, .htm) が入ったフォルダーを選択|Markdown / HTML (.md, .html, .htm) 파일이 있는 로컬 폴더 선택|Selecciona una carpeta local con archivos Markdown / HTML (.md, .html, .htm)
ชื่อ Brain ใหม่|New Brain name|新 Brain 名称|新しい Brain の名前|새 Brain 이름|Nombre del Brain
สร้าง Brain|Create Brain|新建 Brain|作成|만들기|Crear Brain
ประมวลผลในเครื่องและเก็บการตั้งค่าไว้ใน .cachespark โดยไม่แก้ไขโน้ตของคุณ|Local processing. Settings go in .cachespark. Notes stay unchanged.|本地处理。设置保存在 .cachespark，不改变笔记。|ローカル処理。設定は .cachespark に保存し、ノートは変更しません。|로컬 처리. 설정은 .cachespark에 저장하며 노트는 수정하지 않습니다.|Procesamiento local. Los ajustes se guardan en .cachespark sin modificar tus notas.
เมื่อสลับ Brain ทุกหน้าต่างจะเปลี่ยนไปใช้ Brain เดียวกัน|Switching affects every window.|切换将影响所有窗口。|すべてのウィンドウが切り替わります。|모든 창에 적용됩니다.|El cambio afecta a todas las ventanas.
แสดงหรือซ่อนเส้น AI|Toggle AI links|切换 AI 关联|AI リンクの切替|AI 연결 표시 전환|Mostrar u ocultar enlaces IA
ซูมออก|Zoom out|缩小|縮小|축소|Alejar
ซูมเข้า|Zoom in|放大|拡大|확대|Acercar
คืนมุมกล้อง|Reset camera|重置视角|視点を戻す|시점 초기화|Restablecer cámara
เปิดหรือปิดชื่อโน้ต|Toggle note labels|显示或隐藏标签|ラベルの切替|이름 표시 전환|Mostrar u ocultar nombres
หยุดหรือเล่นการเคลื่อนไหว|Pause or play motion|暂停或继续动画|一時停止・再生|일시 정지 또는 재생|Pausar o reanudar
━ ลิงก์จริง|━ Note links|━ 笔记链接|━ 実リンク|━ 실제 연결|━ Enlaces reales
┄ เส้น AI|┄ AI links|┄ AI 关联|┄ AI リンク|┄ AI 연결|┄ Enlaces IA
ลากเพื่อหมุน · เลื่อนเพื่อซูม|Drag to orbit · Scroll to zoom|拖动旋转 · 滚动缩放|ドラッグで回転 · スクロールでズーム|드래그로 회전 · 스크롤로 확대|Arrastra para girar · Rueda para ampliar
โน้ต ·|notes ·|条笔记 ·|ノート ·|노트 ·|notas ·
ลิงก์|links|个链接|リンク|연결|enlaces
โน้ตที่เชื่อมโยง|linked notes|条关联笔记|関連ノート|연결된 노트|notas enlazadas
น้ำหนักการอ่าน|Read weight|读取权重|読み取り重み|읽기 가중치|Peso de lectura
/ 100 · ลดครึ่งทุก 7 วัน|/ 100 · halves every 7 days|/ 100 · 每 7 天减半|/ 100 · 7 日ごとに半減|/ 100 · 7일마다 절반|/ 100 · se reduce a la mitad cada 7 días
บันทึกผ่าน MCP ·|Saved via MCP ·|来自 MCP ·|MCP で保存 ·|MCP로 저장 ·|Guardado por MCP ·
ลบความจำนี้ออกจาก CacheSpark|Forget this memory|删除这条记忆|この記憶を削除|이 기억 삭제|Borrar este recuerdo
ลบความจำนี้จากฐานข้อมูลในเครื่อง?|Delete this memory from the local database?|从本地数据库删除这条记忆？|ローカルの記憶を削除しますか？|로컬 DB에서 삭제할까요?|¿Borrar este recuerdo local?
คัดลอกพาธของโน้ต|Copy note path|复制笔记路径|パスをコピー|경로 복사|Copiar ruta
คัดลอกพาธใน Brain แล้ว|Path copied|已复制路径|コピーしました|경로 복사됨|Ruta copiada
เลือกพาธใต้ชื่อโน้ตเพื่อคัดลอกได้เลย|Select the path below the title to copy it|请选择标题下的路径进行复制|タイトル下のパスを選択してください|제목 아래 경로를 선택하세요|Selecciona la ruta bajo el título
ลิงก์ออก|Outgoing|出链|発リンク|나가는 연결|Salientes
ลิงก์เข้า|Incoming|入链|被リンク|들어오는 연결|Entrantes
เส้น AI · วิเคราะห์จากเนื้อหา|Suggested by content|基于内容的建议|内容からの候補|내용 기반 제안|Sugerencias por contenido
ความคล้าย|Similarity|相似度|類似度|유사도|Similitud
← ทุกโฟลเดอร์|← All folders|← 全部文件夹|← 全フォルダー|← 모든 폴더|← Todas las carpetas
Codex อ่าน|Codex read|Codex 读取|Codex 読取|Codex 읽기|Lectura de Codex
Grok อ่าน|Grok read|Grok 读取|Grok 読取|Grok 읽기|Lectura de Grok
เปิดในกราฟ|Opened|已打开|表示|열기|Apertura
แก้ไข|Edited|已修改|編集|편집|Edición
ย้ายหรือเปลี่ยนชื่อ|Moved or renamed|移动或重命名|移動・名前変更|이동 또는 이름 변경|Traslado o cambio de nombre
ลบ|Deleted|已删除|削除|삭제|Eliminación
เพิ่ม|Added|已添加|追加|추가|Adición
การอ่านผ่านตัวเชื่อม AI การเปิดในกราฟ และการเปลี่ยนไฟล์|Agent reads, opened notes and file changes|智能体读取、打开的笔记和文件更改|エージェントの読取、表示、ファイル変更|에이전트 읽기, 노트 열기 및 파일 변경|Lecturas de agentes, notas abiertas y cambios
▷ เล่นย้อนหลัง|▷ Replay|▷ 回放|▷ 再生|▷ 다시 보기|▷ Repetir
เหตุการณ์|events|次活动|件|개 이벤트|eventos
ฉายบนกราฟปัจจุบัน|Show on the current graph|在当前图中显示|現在のグラフで表示|현재 그래프에 표시|Ver en el grafo actual
ยังไม่มีกิจกรรมตั้งแต่เปิดใช้งาน|No activity yet|暂无活动|履歴なし|활동 없음|Sin actividad
Brain ปัจจุบัน ·|Current Brain ·|当前 Brain ·|現在の Brain ·|현재 Brain ·|Brain actual ·
กำลังเปิด…|Opening…|打开中…|開いています…|여는 중…|Abriendo…
เลือกโฟลเดอร์ในหน้าต่าง Windows…|Choose a folder in Windows…|请在 Windows 选择文件夹…|Windows でフォルダーを選択…|Windows에서 폴더 선택…|Elige una carpeta en Windows…
ยกเลิกแล้ว|Cancelled|已取消|キャンセル|취소됨|Cancelado
เปิดไม่ได้ โปรดตรวจชื่อซ้ำและสิทธิ์ของโฟลเดอร์|Check for a duplicate name or missing folder permissions|请检查重名和文件夹权限|名前の重複と権限を確認してください|이름 중복 및 권한을 확인하세요|Revisa si hay nombres repetidos o faltan permisos
เชื่อมต่อบริการไม่ได้|Service unavailable|服务不可用|接続できません|서비스 연결 실패|Servicio no disponible
ยังไม่มีโน้ต · เพิ่มไฟล์ .md / .html / .htm ในโฟลเดอร์นี้|No notes yet · Add .md / .html / .htm files to this folder|暂无笔记 · 请添加 .md / .html / .htm 文件|ノートなし · .md / .html / .htm ファイルを追加|노트 없음 · .md / .html / .htm 파일 추가|Añade archivos .md / .html / .htm a esta carpeta
กำลังเชื่อมใหม่|Reconnecting|重新连接|再接続中|재연결 중|Reconectando
ไม่พบโน้ตที่ตรงกัน|No matching notes|没有匹配的笔记|一致なし|검색 결과 없음|Sin resultados
คอนเท็กซ์ที่ส่งให้ AI|Context sent to AI|发送给 AI 的上下文|AI に送る文脈|AI에 보낸 문맥|Contexto enviado a la IA
ลดลงเทียบกับอ่านไฟล์คำตอบเดียวต่อโจทย์|Compared with one answer file per question|对比每题一个答案文件|回答ファイル 1 件との比較|질문당 답변 파일 하나와 비교|Frente a un archivo por pregunta
ลดลงเทียบกับทุกไฟล์ที่คัดเลือกแบบเต็ม|Compared with all selected files in full|对比全部选中文件|選択ファイル全文との比較|선택한 전체 파일과 비교|Frente a los archivos completos
ทดสอบ|Tested|测试|テスト|테스트|Pruebas
โจทย์ · พบไฟล์เป้าหมาย|questions · targets|题 · 命中|問 · 一致|개 · 대상|preguntas · objetivos
· พบข้อความสำคัญ|· key passages|· 关键段落|· 重要箇所|· 핵심 구절|· fragmentos clave
นับเฉพาะเอกสารด้วย o200k_base ไม่รวมแชต คำสั่ง และคำตอบ ไม่ใช่ผลประเมินความถูกต้องของ AI|Documents only (o200k_base). Excludes chat, instructions and replies. Not an accuracy score.|仅统计文档 (o200k_base)，不含聊天、指令及回复，不代表准确率。|文書のみ (o200k_base)。会話、指示、回答を除きます。精度ではありません。|문서만 집계 (o200k_base). 채팅, 지시, 답변 제외. 정확도 지표가 아닙니다.|Solo documentos (o200k_base). Excluye chat, instrucciones y respuestas. No mide la precisión.
ไฟล์เดียว|Single file|单文件|単一|파일 하나|Un archivo
· ทุกไฟล์|· all files|· 全部|· 全文|· 전체|· todos
กำลังวัดจากไฟล์ในเครื่อง…|Measuring local files…|正在测量…|計測中…|측정 중…|Midiendo…
Brain นี้ยังไม่มีชุดทดสอบ · ดูยอดใช้งานจริงด้านล่าง|No test set · Usage below|无测试集 · 使用量如下|テストなし · 使用量は下記|테스트 없음 · 아래 사용량 참조|Sin pruebas · Uso a continuación
การใช้งานรวมตัวอย่าง ·|Usage including previews ·|使用量（含预览）·|プレビュー含む ·|미리보기 포함 ·|Uso con vistas previas ·
ครั้ง|calls|次|回|회|llamadas
เทียบการอ่านไฟล์เต็ม · ไม่รวมชุดทดสอบ|Versus full files · excludes tests|对比完整文件 · 不含测试|全文との比較 · テスト除外|전체 파일 대비 · 테스트 제외|Frente al texto completo · sin pruebas
ป้องกันการโยงข้ามพาธ|Blocked links:|已拦截链接|除外リンク|차단 링크|Enlaces bloqueados:
รายการ|items|条|件|건|elementos
รายการลิงก์ที่ไม่ใช้|Excluded links|排除的链接|除外リスト|제외된 링크|Enlaces excluidos
คัดข้อมูลตามโจทย์|Find relevant passages|查找相关段落|関連する箇所を検索|관련 구절 찾기|Buscar fragmentos
ดึงข้อความต้นฉบับพร้อมที่มา ไม่เกิน 1,000 tokens · ประมวลผลในเครื่อง|Local excerpts with sources · Up to 1,000 tokens|本地摘录与来源 · 最多 1,000 词元|出典付き抜粋 · 最大 1,000 トークン|로컬 발췌 및 출처 · 최대 1,000 토큰|Extractos locales con fuentes · Hasta 1.000 tokens
เช่น ถ่ายดาวกี่ภาพ เว้นกี่วินาที|How many frames for star trails, and what gap?|拍星轨需要多少张，间隔多久？|星の軌跡は何枚、何秒間隔？|별 궤적은 몇 장, 몇 초 간격인가요?|¿Cuántas fotos y qué intervalo para las trazas estelares?
กำลังค้นหา…|Searching…|搜索中…|検索中…|검색 중…|Buscando…
ไม่พบข้อมูล หรือดัชนีเพิ่งเปลี่ยน ลองอีกครั้ง|No match or index changed. Try again.|无匹配或索引已更新，请重试。|該当なし、または索引更新。再試行してください。|결과가 없거나 색인이 변경됨. 다시 시도하세요.|Sin resultados o cambió el índice. Reintenta.
เทียบกับอ่านเต็ม|Compared with|对比全文|全文比較|비교 대상|Frente a
ไฟล์ ·|full files ·|个文件 ·|ファイル ·|전체 파일 ·|archivos completos ·
คัดลอกพร้อมแหล่งที่มา|Copy with sources|复制并附来源|出典付きでコピー|출처 포함 복사|Copiar con fuentes
คัดลอกแล้ว|Copied|已复制|コピー済み|복사됨|Copiado
เชื่อมต่อไม่ได้|Connection failed|连接失败|接続失敗|연결 실패|Error de conexión
เส้นความหมายอัตโนมัติ|Semantic suggestions|语义关联建议|意味の近い候補|의미 기반 제안|Sugerencias semánticas
เส้นประสีม่วงเป็นการคาดคะเน ไม่เขียนทับ Markdown · เปิดปิดได้ที่ปุ่ม AI ด้านล่าง|Purple dashes are predictions. Toggle AI below. Markdown is unchanged.|紫色虚线表示预测，不改写 Markdown。用下方 AI 切换。|紫の破線は予測です。下の AI で切替。Markdown は変更しません。|보라색 점선은 예측입니다. 아래 AI로 전환. Markdown은 그대로입니다.|Las líneas violetas son sugerencias. Usa IA abajo. No se modifica Markdown.
กำลังอ่านความหมายในเครื่อง…|Analyzing locally…|本地分析中…|解析中…|분석 중…|Analizando…
โมเดลไม่พร้อมใช้งาน|Model unavailable|模型不可用|モデルは利用不可|모델 사용 불가|Modelo no disponible
MiniLM · เทียบชื่อและเนื้อหาช่วงต้น คะแนนยิ่งสูงยิ่งคล้าย ยังไม่ใช่ลิงก์จริง|MiniLM compares titles and opening passages. Higher means closer, not a confirmed link.|MiniLM 比较标题与开头，越高越相似，并非实际链接。|MiniLM でタイトルと冒頭を比較。高いほど類似。実リンクではありません。|MiniLM으로 제목과 첫 부분 비교. 높을수록 유사하며 실제 연결이 아닙니다.|MiniLM compara títulos e inicios. Más alto indica similitud, no un enlace real.
· มีโน้ตโดดเดี่ยว|· isolated note|· 孤立笔记|· 孤立ノート|· 단독 노트|· nota aislada
รวมสำเนาที่ข้อความเหมือนกันไว้ในการ์ดเดียว · ดูสรุปข้ามไฟล์ที่กลุ่มความรู้|Identical notes share a card. See Topics for cross-note summaries.|相同内容共用一张卡片。跨文件摘要见主题。|同じ内容をまとめます。横断要約はトピックへ。|같은 내용은 한 카드로 합칩니다. 주제에서 요약을 확인하세요.|Una ficha por contenido idéntico. Consulta Temas para resúmenes.
อ่านต้นฉบับ|Open source note|打开原文|原文を開く|원문 열기|Abrir original
กลุ่มความรู้ ·|Topics ·|主题 ·|トピック ·|주제 ·|Temas ·
กำลังจัดกลุ่มในเครื่อง…|Grouping locally…|本地分组中…|分類中…|그룹화 중…|Agrupando…
ไม่พบโมเดลในเครื่อง|Local model missing|缺少本地模型|モデルなし|로컬 모델 없음|Falta el modelo local
จับกลุ่มจากความคล้ายกับโน้ตหลัก ≥ 0.64 · คัดข้อความร่วมและตัดคำซ้ำโดยไม่ย้ายไฟล์|Similarity to anchor ≥ 0.64. Repeated excerpts are merged; files never move.|与中心相似度 ≥ 0.64。合并重复段落，不移动文件。|中心との類似度 ≥ 0.64。重複を統合しファイルは移動しません。|중심과 유사도 ≥ 0.64. 중복 문구만 병합하며 파일은 이동하지 않습니다.|Similitud con el centro ≥ 0,64. Se combinan extractos sin mover archivos.
ยังไม่มีโน้ตที่ใกล้กันพอ|No close matches yet|暂无相近笔记|類似なし|유사한 노트 없음|Sin coincidencias cercanas
ข้อความ|passages|段|箇所|구절|fragmentos
สมาชิกทั้งหมด|All members|全部成员|全メンバー|모든 항목|Miembros
สิทธิ์ความจำ AI|Agent permissions|智能体权限|エージェント権限|에이전트 권한|Permisos de agentes
· ประมวลผลในเครื่อง|· Local processing|· 本地处理|· ローカル処理|· 로컬 처리|· Procesamiento local
ให้สิทธิ์เฉพาะแอปที่ไว้ใจได้ ข้อความที่ส่งให้ AI อาจออกจากเครื่องตามการตั้งค่าของแอปนั้น ชื่อผู้เรียกเป็นป้ายกำกับ ไม่ใช่การยืนยันตัวตน|Trust only known clients. They may send excerpts off device. Labels do not verify identity.|仅授权可信客户端。内容可能外传，标签不能验证身份。|信頼するアプリのみ許可。内容が外部に送信される場合があります。ラベルは認証ではありません。|신뢰하는 앱만 허용하세요. 내용이 외부로 전송될 수 있습니다. 이름은 인증 수단이 아닙니다.|Autoriza solo clientes de confianza. Pueden enviar texto fuera del equipo. Las etiquetas no verifican la identidad.
ไม่อนุญาต|Off|禁止|許可しない|허용 안 함|Desactivado
ค้นและอ่านบริบท|Search and read|搜索与读取|検索・読み取り|검색 및 읽기|Buscar y leer
อ่านและบันทึกความจำเพิ่ม|Read and save memories|读取与保存记忆|読み取り・保存|읽기 및 저장|Leer y guardar
บันทึกสิทธิ์ไม่สำเร็จ|Could not save permissions|权限保存失败|保存失敗|권한 저장 실패|Error al guardar permisos
คัดลอกการตั้งค่า MCP ·|Copy MCP config ·|复制 MCP 配置 ·|MCP 設定をコピー ·|MCP 설정 복사 ·|Copiar configuración MCP ·
เชื่อมผ่าน stdio · เปิด CacheSpark ไว้ขณะใช้งาน ข้อมูลที่ AI ขอจดเก็บในฐานข้อมูลของ Brain นี้ ลบได้จากหน้าโน้ต ไม่แก้ Markdown|Keep CacheSpark running for stdio. Saved facts live in this Brain’s database. Delete them from note details. Markdown stays unchanged.|使用 stdio 时保持运行。记忆保存在当前 Brain 的数据库，可在笔记详情删除，不修改 Markdown。|stdio 使用時は起動したままに。記憶は Brain の DB に保存し詳細から削除できます。Markdown は変更しません。|stdio 사용 시 앱을 켜 두세요. 기억은 Brain DB에 저장되며 상세에서 삭제할 수 있습니다. Markdown은 그대로입니다.|Mantén CacheSpark activo para stdio. Los recuerdos se guardan en la base del Brain. Elimínalos desde los detalles. Markdown no cambia.
พื้นหลัง|Background|背景|背景|배경|Fondo
ภาพหรือวิดีโอ|Image or video|图片或视频|画像・動画|사진 또는 동영상|Imagen o vídeo
เอาออก|Remove|移除|削除|제거|Quitar
ความสว่าง|Brightness|亮度|明るさ|밝기|Brillo
เส้นประสาท|Fibres|神经纤维|神経線維|신경 섬유|Fibras
เซลล์ประสาท|Neurons|神经元|ニューロン|뉴런|Neuronas
กระแสไฟ|Current|电流|電流|전류|Corriente
เปิดกระแสไฟ|Show currents|显示电流|電流を表示|전류 표시|Mostrar corriente
สีเมื่ออ่าน|Read highlights|读取高亮|読取の色|읽기 강조|Lecturas
แยกสีตามโฟลเดอร์|Color by folder|按文件夹着色|フォルダー別の色|폴더별 색상|Color por carpeta
คืนค่าเริ่มต้น|Reset appearance|恢复默认|初期設定に戻す|설정 초기화|Restablecer
โฟลเดอร์หลัก|Root folder|根文件夹|ルート|루트 폴더|Carpeta raíz
ไฟล์ไม่รองรับหรือเกิน 100 MB|Unsupported file or over 100 MB|格式不支持或超过 100 MB|未対応または 100 MB 超|미지원 또는 100 MB 초과|Formato no compatible o más de 100 MB
บันทึกในเครื่องไม่สำเร็จ|Local save failed|本地保存失败|保存失敗|로컬 저장 실패|Error al guardar
ใช้ในเครื่องนี้เท่านั้น · สูงสุด 100 MB|Local only · 100 MB max|仅本地 · 最大 100 MB|ローカルのみ · 最大 100 MB|로컬 전용 · 최대 100 MB|Solo local · Máx. 100 MB
สีตามหมวด|Folder colors|文件夹颜色|フォルダーの色|폴더 색상|Colores de carpetas
ตั้งค่าสี|Graph colors|图谱颜色|グラフの色|그래프 색상|Colores del grafo
คัดลอก|Copy|复制|コピー|복사|Copiar
โหมดอ่าน · ปิดสคริปต์และสื่อภายนอก|Reader · Scripts and external media disabled|阅读模式 · 已禁用脚本与外部媒体|閲覧用 · スクリプトと外部メディアは無効|읽기 모드 · 스크립트 및 외부 미디어 차단|Lectura · Sin scripts ni contenido externo
ไม่พบข้อความในไฟล์|No readable text|没有可读文本|テキストなし|읽을 텍스트 없음|Sin texto legible
ค้นทั้ง Brain · ตัวอย่างผลลัพธ์ของ cachespark_recall|Search the entire Brain · Preview cachespark_recall|搜索整个 Brain · 预览 cachespark_recall|Brain 全体を検索 · cachespark_recall プレビュー|전체 Brain 검색 · cachespark_recall 미리보기|Buscar en todo el Brain · Vista previa de cachespark_recall
⚡ อัตโนมัติ · ◆ คัดย่อ · ▤ เต็มไฟล์ · ◇ ไม่ทราบ|⚡ Auto · ◆ Excerpts · ▤ Full file · ◇ Unknown|⚡ 自动 · ◆ 摘录 · ▤ 全文 · ◇ 未知|⚡ 自動 · ◆ 抜粋 · ▤ 全文 · ◇ 不明|⚡ 자동 · ◆ 발췌 · ▤ 전체 · ◇ 알 수 없음|⚡ Auto · ◆ Extractos · ▤ Completo · ◇ Desconocido
สะสม · เฉพาะการคัดย่อของเอเจนต์|All time · Agent retrievals only|累计 · 仅智能体检索|累計 · エージェント検索のみ|누적 · 에이전트 검색만|Histórico · Solo consultas de agentes
นับเฉพาะการอ่านผ่าน CacheSpark · ไม่รวมพรีวิวและชุดทดสอบ|Tracked reads only · Excludes previews and benchmarks|仅统计已跟踪的读取，不含预览和测试|記録した読み取りのみ · プレビューとテストを除く|기록된 읽기만 · 미리보기 및 테스트 제외|Solo lecturas registradas · Sin vistas previas ni pruebas
รายวัน · เวลาท้องถิ่น|By day · Local time|按天 · 当地时间|日別 · 現地時間|일별 · 현지 시간|Por día · Hora local
ตั้งค่าตามโปรเจกต์ · ตรวจคำสั่งก่อนใช้ ไม่เขียนทับกฎเดิม|Per project · Review and merge these snippets with your existing rules.|按项目 · 请检查并合并现有规则|プロジェクトごとに確認し既存ルールと統合|프로젝트별로 검토 후 기존 규칙과 병합|Por proyecto · Revisa y combina con las reglas existentes
ต้องยืนยัน Trust ก่อนใช้ AUTO|AUTO requires trust in Codex|启用 AUTO 前请在 Codex 中确认信任|AUTO には Codex の信頼設定が必要です|AUTO 사용 전 Codex에서 신뢰 승인 필요|AUTO requiere autorización en Codex
เปิด Settings → Hooks หรือ /hooks ตรวจ UserPromptSubmit ของ CacheSpark: bridge.mjs สำหรับปลั๊กอิน หรือ auto.mjs สำหรับการตั้งค่าเอง แล้วกด Trust เฉพาะรายการที่ตรวจแล้ว|In Settings → Hooks or /hooks, review CacheSpark UserPromptSubmit: bridge.mjs for the plugin or auto.mjs for manual setup. Trust only the verified entry.|在 Settings → Hooks 或 /hooks 检查 CacheSpark 的 UserPromptSubmit。仅信任已验证的插件 bridge.mjs 或手动配置的 auto.mjs。|Settings → Hooks または /hooks で CacheSpark の UserPromptSubmit（プラグインは bridge.mjs、手動は auto.mjs）を確認し、確認済みの項目のみ信頼します。|Settings → Hooks 또는 /hooks에서 CacheSpark UserPromptSubmit을 확인하세요. 플러그인 bridge.mjs 또는 수동 auto.mjs 중 확인한 항목만 신뢰하세요.|En Settings → Hooks o /hooks, verifica UserPromptSubmit de CacheSpark: bridge.mjs para el plugin o auto.mjs para configuración manual. Autoriza solo la entrada verificada.
เริ่มเซสชันใหม่แล้วถามเรื่องใน Brain มองหา ⚡ AUTO ในประวัติ หากคำสั่งเปลี่ยนให้ตรวจอีกครั้ง|Ask about a note in a new session. Look for ⚡ AUTO in Activity. Review again if the command changes.|新建会话并询问笔记内容，在活动中查看 ⚡ AUTO。命令变更后请重新检查。|新しいセッションでノートについて質問し、履歴で ⚡ AUTO を確認します。コマンド変更時は再確認してください。|새 세션에서 노트에 관해 묻고 활동에서 ⚡ AUTO를 확인하세요. 명령이 변경되면 다시 검토하세요.|Pregunta por una nota en una sesión nueva. Busca ⚡ AUTO en Actividad. Revisa de nuevo si cambia el comando.
เปิดเลือกภาษา|Choose language|选择语言|言語を選択|언어 선택|Elegir idioma`.split('\n').map(line=>{
 const words=line.split('|')
 return [words[0],words[column]]
}))
export function tr(key){return strings.get(key)??key}

const rect=(fill,h=24,y=0)=>'<rect width="36" height="'+h+'" y="'+y+'" fill="'+fill+'"/>'
const star=(x,y,s)=>'<path fill="#ffde00" transform="translate('+x+' '+y+') scale('+s+')" d="M0-5 1-1.5 5-1.5 2 1 3 5 0 2.5-3 5-2 1-5-1.5-1-1.5Z"/>'
const flags={
 th:rect('#bd2038')+rect('white',16,4)+rect('#292969',8,8),
 en:rect('#13366f')+'<path stroke="white" stroke-width="5" d="M0 0L36 24M36 0L0 24"/><path stroke="#c81538" stroke-width="2" d="M0 0L36 24M36 0L0 24"/>'+rect('white',8,8)+'<path stroke="white" stroke-width="8" d="M18 0V24"/>'+rect('#c81538',4,10)+'<path stroke="#c81538" stroke-width="4" d="M18 0V24"/>',
 zh:rect('#de2910')+star(6,6,.78)+star(12,2,.26)+star(14,5,.26)+star(14,8,.26)+star(12,11,.26),
 ja:rect('white')+'<circle cx="18" cy="12" r="7" fill="#bc002d"/>',
 ko:rect('white')+'<g transform="rotate(34 18 12)"><circle cx="18" cy="12" r="6" fill="#0047a0"/><path d="M12 12a6 6 0 0 1 12 0a3 3 0 0 1-6 0a3 3 0 0 0-6 0" fill="#cd2e3a"/><path stroke="#111" stroke-width="1.2" d="M6 9v6M8 9v6M10 9v6M26 9v2.5m0 1v2.5M28 9v2.5m0 1v2.5M30 9v2.5m0 1v2.5"/></g><path stroke="#111" stroke-width="1.2" d="M24 4l3 4M26 3l3 4M28 2l3 4M6 18l3 4M8 17l3 4M10 16l3 4"/>',
 es:rect('#bd1831')+rect('#ffc400',12,6)+'<path d="M9 10h4v4l-2 1-2-1z" fill="#a30c28"/>'
}
function flag(code){
 const el=document.createElement('span')
 el.innerHTML='<svg class="flag" aria-hidden="true" viewBox="0 0 36 24">'+flags[code]+'</svg>'
 return el.firstChild
}
export function languageMenu(){
 document.documentElement.lang=lang==='zh'?'zh-CN':lang
 // Translate only static UI, before mounting note data.
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
 while(walker.nextNode()){
   const node=walker.currentNode,key=node.data.trim()
   if(strings.has(key))node.data=node.data.replace(key,tr(key))
 }
 for(const key of ['title','placeholder'])for(const el of document.querySelectorAll('['+key+']'))el[key]=tr(el[key])
 const toggle=document.querySelector('#language'),menu=document.querySelector('#choices')
 toggle.append(flag(lang),lang.toUpperCase())
 toggle.setAttribute('aria-label',tr('เปิดเลือกภาษา')+' · '+names[lang])
 function expand(visible){menu.hidden=!visible;toggle.setAttribute('aria-expanded',String(visible))}
 toggle.onclick=()=>expand(menu.hidden)
 for(const [code,name] of Object.entries(names)){
   const btn=document.createElement('button')
   btn.lang=code
   btn.append(flag(code),name)
   btn.setAttribute('aria-pressed',String(lang===code))
   btn.onclick=()=>{
     expand(false)
     if(lang===code)return
     localStorage.setItem(storageKey,code)
     location.reload()
   }
   menu.append(btn)
 }
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#languages'))expand(false)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){expand(false);toggle.focus()}})
 document.querySelector('#languages').onfocusout=e=>{if(e.relatedTarget&&!e.relatedTarget.closest('#languages'))expand(false)}
}
