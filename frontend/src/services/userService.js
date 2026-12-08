import api from "./api";

export async function getUserProfile() {
  const response = await api.get("/users/me");

  if (!response.data || typeof response.data !== "object") {
    throw new Error("Invalid user profile response.");
  }

  return response.data;
}

export async function updateUserProfile(profile) {
  const response = await api.put("/users/me", profile);

  if (!response.data || typeof response.data !== "object") {
    throw new Error("Invalid updated profile response.");
  }

  return response.data;
}
