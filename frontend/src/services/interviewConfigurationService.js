
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(endpoint, options = {}) {
  const response = await fetch(
    `${API_BASE_URL}/interview-configurations${endpoint}`,
    {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    }
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Request failed.");
  }

  return result.data;
}

export const getConfigurations = () => {
  return request("/");
};

export const getConfiguration = (id) => {
  return request(`/${id}`);
};

export const getConfigurationByLanguage = (language) => {
  return request(`/language/${language}`);
};

export const createConfiguration = (data) => {
  return request("/", {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const updateConfiguration = (id, data) => {
  return request(`/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
};

export const deleteConfiguration = (id) => {
  return request(`/${id}`, {
    method: "DELETE",
  });
};
