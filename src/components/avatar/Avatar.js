import { FaUser } from 'react-icons/fa';
import './avatar.css';

export const Avatar = ({ usuario, setUserMenu }) => {
  const handleClick = (e) => {
    e.preventDefault();
    setUserMenu((m) => !m);
  };

  return (
    <div onClick={handleClick}>
      {usuario.avatar ? (
        <img
          src={`${import.meta.env.VITE_BACKEND_URL}/uploads/${usuario.avatar}`}
          alt={usuario.name}
          className="user-avatar"
        />
      ) : (
        <FaUser className="user-avatar" />
      )}
    </div>
  );
};
