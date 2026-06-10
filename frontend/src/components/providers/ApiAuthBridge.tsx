import { useAuth } from "@clerk/react";
import { useEffect } from "react";
import { setClerkTokenGetter } from "@/lib/apiClient";

export const ApiAuthBridge = (): null => {
  const { getToken } = useAuth();

  useEffect(() => setClerkTokenGetter(getToken), [getToken]);

  return null;
};
