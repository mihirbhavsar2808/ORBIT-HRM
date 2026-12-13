import { request } from "./apiClient";

export async function fetchAttendance(params = {}) {
  const cleanParams = {};
  Object.keys(params).forEach((k) => {
    if (params[k] !== undefined && params[k] !== null && params[k] !== "") {
      cleanParams[k] = params[k];
    }
  });
  if (!cleanParams.page_size && !cleanParams.all) {
    cleanParams.all = "true";
  }
  const query = new URLSearchParams(cleanParams).toString();
  return request(`/attendance/${query ? "?" + query : ""}`);
}

export async function fetchMyAttendance(params = {}) {
  const query = new URLSearchParams(params).toString();
  return request(`/attendance/my_attendance/${query ? "?" + query : ""}`);
}

export async function checkIn() {
  return request("/attendance/check_in/", {
    method: "POST",
  });
}

export async function checkOut() {
  return request("/attendance/check_out/", {
    method: "POST",
  });
}

export async function correctAttendance(id, data) {
  return request(`/attendance/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function updateAttendanceStatus(id, status) {
  return request(`/attendance/${id}/mark_status/`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });
}

export async function bulkMarkAttendance(status, date) {
  return request("/attendance/bulk_mark/", {
    method: "POST",
    body: JSON.stringify({ status, date }),
  });
}

export async function fetchAttendanceSummary(params = {}) {
  const query = new URLSearchParams(params).toString();
  return request(`/attendance/summary/${query ? "?" + query : ""}`);
}
