import { request } from "./apiClient";

export async function fetchDepartments(params = {}) {
  const cleanParams = { ...params };
  if (!cleanParams.page_size && !cleanParams.all) {
    cleanParams.all = "true";
  }
  const query = new URLSearchParams(cleanParams).toString();
  return request(`/departments/${query ? "?" + query : ""}`);
}

export async function createDepartment(data) {
  const res = await request("/departments/", {
    method: "POST",
    body: JSON.stringify(data),
  });
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("departments_updated"));
  }
  return res;
}
