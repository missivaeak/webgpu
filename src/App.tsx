import "./index.css";
import Canvas from "./Canvas";

export default function App() {
  return (
    <>
      <header>
        <h1>WebGPU Prototype</h1>
      </header>
      <main id="main">
        <Canvas />
      </main>
      <footer>
        <a href="https://www.missivaeak.com/">↼ Portfolio</a>
      </footer>
    </>
  );
}
