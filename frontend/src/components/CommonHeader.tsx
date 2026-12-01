import React from 'react';
import { SignedIn, SignedOut, UserButton, useClerk, useUser } from '../lib/auth-stub';
import { Menu as MenuIcon, Home, Settings } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Dropdown, MenuProps } from 'antd';
import { useHeader } from '../context/HeaderContext';

export const CommonHeader: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { openSignIn } = useClerk();
    const { user } = useUser();
    const { title, subtitle, extraContent, showShieldIcon } = useHeader();

    const userEmail = user?.primaryEmailAddress?.emailAddress?.toLowerCase();
    // @ts-ignore
    const whitelistStr = import.meta.env.VITE_ADMIN_WHITELIST || '';
    const adminWhitelist = whitelistStr.split(',').map((e: string) => e.trim().toLowerCase());

    const isAdmin =
        user?.publicMetadata?.role === 'admin' ||
        (userEmail && adminWhitelist.includes(userEmail));

    const isDemoPage = location.pathname === '/demo';

    const adminMenuItems: MenuProps['items'] = [
        {
            key: 'dashboard',
            label: '管理控制台',
            onClick: () => navigate('/admin'),
        },
        {
            key: 'customers',
            label: '客户档案管理',
            onClick: () => navigate('/admin'), // In MVP, pointing to same place
        },
        {
            key: 'ai-logs',
            label: 'AI 决策日志',
            disabled: true,
        },
        {
            type: 'divider',
        },
        {
            key: 'settings',
            label: '系统设置',
            disabled: true,
        },
    ];

    return (
        <header style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0 20px',
            height: isDemoPage ? '64px' : '56px',
            background: '#F8FAFC',
            borderBottom: '1px solid #E2E8F0',
            zIndex: 1000,
            position: 'relative',
            transition: 'height 0.3s ease'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', minWidth: 0 }}>
                <div
                    style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', flexShrink: 0 }}
                    onClick={() => navigate('/')}
                    title="Home"
                >
                    <img
                        src="/digifi_icon.png"
                        alt="digiFi"
                        style={{ width: '32px', height: '32px', objectFit: 'contain', display: 'block' }}
                    />
                    {!isDemoPage && <h3 style={{ color: '#172033', margin: 0, fontSize: '1.15rem', fontWeight: 700, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>digiFi</h3>}
                </div>

                {isDemoPage && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                        <div style={{ minWidth: 0 }}>
                            <h1 style={{
                                margin: 0,
                                fontSize: '18px',
                                fontWeight: 'bold',
                                background: 'linear-gradient(110deg, #642DF5 0%, #315CEB 58%, #06B6D4 100%)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                whiteSpace: 'nowrap'
                            }}>
                                digiFi Shield
                            </h1>
                            <p style={{ margin: 0, fontSize: '11px', color: '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {subtitle}
                            </p>
                        </div>
                    </div>
                )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {isDemoPage && extraContent}

                {!isDemoPage && (
                    <button
                        onClick={() => navigate('/platform')}
                        style={{
                            padding: '9px 22px',
                            background: 'linear-gradient(110deg, #642DF5 0%, #315CEB 58%, #06B6D4 100%)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '10px',
                            fontSize: '0.9rem',
                            fontWeight: 600,
                            letterSpacing: '0.01em',
                            cursor: 'pointer',
                            boxShadow: '0 4px 14px rgba(91, 61, 245, 0.25)',
                            transition: 'transform 0.16s ease, box-shadow 0.2s ease'
                        }}
                        onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(91, 61, 245, 0.32)'; }}
                        onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(91, 61, 245, 0.25)'; }}
                    >
                        Launch App
                    </button>
                )}
            </div>
        </header>
    );
};
