import React from "react";
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      error: false,
    };
  }
  static getDerivedStateFromError() {
    return {
      error: true,
    };
  }
  render() {
    return this.state.error ? (
      <main className={"fallback"}>
        <h1>{"Không mở được phiên ôn tập"}</h1>
        <p>
          {
            "Hãy tải lại trang tại đường dẫn hiện tại để thử mở phiên ôn tập. Dữ liệu đã lưu không bị xóa."
          }
        </p>
        <button onClick={() => location.reload()}>{"Tải lại trang"}</button>
      </main>
    ) : (
      this.props.children
    );
  }
}
export { ErrorBoundary };
