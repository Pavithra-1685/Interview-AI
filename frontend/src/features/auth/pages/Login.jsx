import React,{ useState } from "react";
import { useNavigate,Link } from 'react-router'
import "../auth.form.scss";
import { useAuth } from "../hooks/useAuth";

const Login = () => {

  const { loading,handleLogin } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("")
    if (!email.trim() || !password) {
      setError("Please enter your email and password.")
      return
    }
    const result = await handleLogin({ email, password })
    if (result?.success) {
      navigate('/')
    } else {
      setError(result?.error || "Login failed. Please check your credentials.")
    }
  };

  if(loading){
    return (<main className="loading-screen"><h1>Loading...</h1></main>)
  }

  return (
    <main>
      <div className="form-container">
        <h1>Login</h1>

        <form className="form" onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="email">Email</label>
            <input
              value={email}
              onChange={(e) => { setEmail(e.target.value)}}
              type="email"
              id="email"
              name="email"
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="password">Password</label>
            <input
              value={password}
              onChange={(e)=>{setPassword(e.target.value)}}
              type="password"
              id="password"
              name="password"
              placeholder="Enter your password"
              required
            />
          </div>

          {error && <p className="error-message" role="alert">{error}</p>}

          <button type="submit" className="btn btn-primary">
            Login
          </button>
        </form>
        <p>Don't have an account? <Link to="/register">Register</Link></p>
      </div>
    </main>
  );
};

export default Login;