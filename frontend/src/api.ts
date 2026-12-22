const API_URL = import.meta.env.VITE_API_URL;

export async function checkBackend() {
  try {
    const response = await fetch(`${API_URL}/api/health`);

    if (!response.ok) {
      throw new Error("Backend connection failed");
    }

    const data = await response.json();

    console.log("PULSE Backend Connected:", data);

    return data;
  } catch (error) {
    console.error("PULSE API Error:", error);
    return null;
  }
}