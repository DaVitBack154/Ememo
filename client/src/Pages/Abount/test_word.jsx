// import React, { useRef } from "react";
// import { CKEditor } from "@ckeditor/ckeditor5-react";
// import DecoupledEditor from "@ckeditor/ckeditor5-build-decoupled-document";

// export default function WordLikeEditor() {
//   const editorRef = useRef();

//   return (
//     <div style={{ background: "#f3f5f9", minHeight: "100vh", padding: "40px" }}>
//       <div
//         style={{
//           maxWidth: "210mm",
//           margin: "0 auto",
//           background: "white",
//           boxShadow: "0 0 10px rgba(0,0,0,0.2)",
//           padding: "40px"
//         }}
//       >
//         <CKEditor
//           editor={DecoupledEditor}
//           data="<h3>INTERNAL MEMORANDUM</h3><p>เริ่มพิมพ์ที่นี่...</p>"
//           onReady={(editor) => {
//             // attach toolbar เหมือน Word
//             const toolbarContainer = document.querySelector("#toolbar-container");
//             toolbarContainer.appendChild(editor.ui.view.toolbar.element);
//             editorRef.current = editor;
//           }}
//           onChange={(event, editor) => {
//             console.log(editor.getData());
//           }}
//         />
//       </div>

//       {/* toolbar ด้านบน */}
//       <div
//         id="toolbar-container"
//         style={{
//           position: "sticky",
//           top: 0,
//           background: "white",
//           zIndex: 10,
//           borderBottom: "1px solid #ddd",
//           padding: "5px 0"
//         }}
//       ></div>
//     </div>
//   );
// }
