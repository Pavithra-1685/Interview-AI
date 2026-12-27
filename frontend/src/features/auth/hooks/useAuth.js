import { useContext } from 'react';
import { AuthContext } from "../auth.context"; //state
import { login, register, logout } from '../services/auth.api'; //api

export const useAuth = () => {
      
     const context = useContext(AuthContext)
     const { user, setUser, loading, setLoading } = context;

     const handleLogin = async ({ email, password }) => {
        setLoading(true);

        try {
            const data = await login({ email, password });
            if (data && data.user) {
                setUser(data.user)
                return { success: true }
            }
            return { success: false, error: "Invalid server response." }
        } catch (err) {
            return {
                success: false,
                error: err.response?.data?.message || err.message || "Login failed."
            }
        } finally {
            setLoading(false)
        }
     }

     const handleRegister = async ({ username, email, password }) => {
         setLoading(true)

         try {
            const data = await register({ username, email, password });
            if (data && data.user) {
                setUser(data.user)
                return { success: true }
            }
            return { success: false, error: "Invalid server response." }
         } catch (err) {
            return {
                success: false,
                error: err.response?.data?.message || err.message || "Registration failed."
            }
         } finally {
            setLoading(false)
         }
     }

     const handleLogout = async () => {
      setLoading(true)

      try {
        await logout()
        setUser(null)
        return { success: true }
      } catch (err) {
        console.error("Logout failed:", err)
        setUser(null)
        return {
            success: false,
            error: err.response?.data?.message || err.message || "Logout failed."
        }
      } finally {
        setLoading(false)
      }
     }

     return { user, loading, handleRegister, handleLogin, handleLogout }

}