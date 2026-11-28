import { Outlet, type RouteObject } from "react-router";
import { SolutionsPage } from "./pages/SolutionsPage";

function Layout() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-bold">Préflop Expresso 3-max</h1>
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
    children: [{ index: true, element: <SolutionsPage /> }],
  },
];
