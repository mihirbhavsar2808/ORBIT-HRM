import { request } from "./apiClient";

export async function fetchPerformanceReviews(params = {}) {
  const query = new URLSearchParams(params).toString();
  return request(`/reviews/${query ? "?" + query : ""}`);
}

export async function createPerformanceReview(data) {
  return request("/reviews/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updatePerformanceReview(id, data) {
  return request(`/reviews/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deletePerformanceReview(id) {
  return request(`/reviews/${id}/`, {
    method: "DELETE",
  });
}

export async function completePerformanceReview(id) {
  return request(`/reviews/${id}/complete/`, {
    method: "POST",
  });
}

export async function fetchTrainings(params = {}) {
  const query = new URLSearchParams(params).toString();
  return request(`/training/${query ? "?" + query : ""}`);
}

export async function createTraining(data) {
  return request("/training/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTraining(id, data) {
  return request(`/training/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteTraining(id) {
  return request(`/training/${id}/`, {
    method: "DELETE",
  });
}
