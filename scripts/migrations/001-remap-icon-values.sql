-- Migration: Remap legacy icon values to new icon set
-- Run against the subscriptions table to update old icon strings

UPDATE subscriptions SET icon = 'tv'        WHERE icon = 'clapperboard';
UPDATE subscriptions SET icon = 'briefcase' WHERE icon = 'layoutDashboard';
UPDATE subscriptions SET icon = 'cloud'     WHERE icon = 'server';
UPDATE subscriptions SET icon = 'cloud'     WHERE icon = 'rocket';
UPDATE subscriptions SET icon = 'creditCard' WHERE icon = 'wallet';
UPDATE subscriptions SET icon = 'heart'     WHERE icon = 'heartPulse';
UPDATE subscriptions SET icon = 'sparkles'  WHERE icon = 'brain';
UPDATE subscriptions SET icon = 'trendingUp' WHERE icon = 'megaphone';
UPDATE subscriptions SET icon = 'tv'        WHERE icon = 'pieChart';
UPDATE subscriptions SET icon = 'shapes'    WHERE icon = 'handshake';
UPDATE subscriptions SET icon = 'shapes'    WHERE icon = 'bell';
UPDATE subscriptions SET icon = 'shapes'    WHERE icon = 'calendar';
