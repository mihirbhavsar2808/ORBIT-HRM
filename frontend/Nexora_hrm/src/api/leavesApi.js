import { request } from "./apiClient";

export async function fetchLeaves(params = {}) {
  const cleanParams = {};
  Object.keys(params).forEach((k) => {
    if (params[k] !== undefined && params[k] !== null && params[k] !== "") {
      cleanParams[k] = params[k];
    }
  });
  if (!cleanParams.page_size) {
    cleanParams.page_size = "500";
  }
  const query = new URLSearchParams(cleanParams).toString();
  return request(`/leaves/${query ? "?" + query : ""}`);
}

export async function fetchMyLeaves() {
  return request("/leaves/my_leaves/");
}

export async function createLeaveRequest(data) {
  return request("/leaves/my_leaves/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function approveLeaveRequest(id) {
  return request(`/leaves/${id}/approve/`, {
    method: "POST",
  });
}

export async function rejectLeaveRequest(id, rejection_reason) {
  return request(`/leaves/${id}/reject/`, {
    method: "POST",
    body: JSON.stringify({ rejection_reason }),
  });
}

export async function cancelLeaveRequest(id) {
  return request(`/leaves/${id}/cancel/`, {
    method: "POST",
  });
}

export async function updateLeaveStatus(id, status, rejection_reason = "") {
  if (status === "Approved") {
    return approveLeaveRequest(id);
  }
  if (status === "Rejected") {
    return rejectLeaveRequest(id, rejection_reason);
  }
  if (status === "Cancelled") {
    return cancelLeaveRequest(id);
  }
  return request(`/leaves/${id}/`, {
    method: "PATCH",
    body: JSON.stringify({ status, rejection_reason }),
  });
}
