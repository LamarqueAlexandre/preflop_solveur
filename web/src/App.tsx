import { Link, Outlet, type RouteObject } from "react-router";
import { BestResponsePage } from "./pages/BestResponsePage";
import { BestResponseResultPage } from "./pages/BestResponseResultPage";
import { EditorPage } from "./pages/EditorPage";
import { SolutionsPage } from "./pages/SolutionsPage";
import { SpotPage } from "./pages/SpotPage";

function Layout() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-bold">
          <Link to="/">Préflop Expresso 3-max</Link>
        </h1>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

/** Route table, shared by the app (browser router) and the tests (memory router). */
export const routes: RouteObject[] = [
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <SolutionsPage /> },
      { path: "solutions/:fingerprint", element: <SpotPage /> },
      { path: "solutions/:fingerprint/:nodeId", element: <SpotPage /> },
      { path: "solutions/:fingerprint/:nodeId/edit", element: <EditorPage /> },
      { path: "solutions/:fingerprint/best-response", element: <BestResponsePage /> },
      { path: "best-response/:jobId", element: <BestResponseResultPage /> },
    ],
  },
];
