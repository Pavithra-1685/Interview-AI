import React, { useState } from 'react'
import { useNavigate,Link } from 'react-router'
import "../auth.form.scss";
import { useAuth } from '../hooks/useAuth';

const Register = () => {
  
  const navigate = useNavigate();
  
  const [username, setUsername ] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")

  const { loading, handleRegister } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("")
    if (!username.trim() || !email.trim() || !password) {
      setError("Please fill in username, email, and password.")
      return
    }
    const result = await handleRegister({ username, email, password })
    if (result?.success) {
      navigate('/')
    } else {
      setError(result?.error || "Registration failed. Please try again.")
    }
  };

  if(loading){
      return(<main className="loading-screen"><h1>Loading...</h1></main>)
  }

  return (
     <main>
      <div className="form-container">
        <h1>Register</h1>

        <form className="form" onSubmit={handleSubmit}>
          <div className='input-group'>
            <label htmlFor="username">Username</label>
            <input
              value={username}
              onChange={(e) => { setUsername(e.target.value)}}
              type="text"
              id="username"
              name="username"
              placeholder="Enter your username"
              required
            />
          </div>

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
              onChange={(e) => { setPassword(e.target.value)}}
              type="password"
              id="password"
              name="password"
              placeholder="Enter your password"
              required
            />
          </div>

          {error && <p className="error-message" role="alert">{error}</p>}

          <button type="submit" className="btn btn-primary">
            Register
          </button>
        </form>

        <p>Already have an account? <Link to="/login">Login</Link></p>
      </div>
    </main>
  )
}

export default Register