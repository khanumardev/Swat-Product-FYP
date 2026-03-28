import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from flask import current_app
import logging

logger = logging.getLogger(__name__)


def send_order_status_email(order, user_email, user_name, old_status, new_status):
    """
    Send email notification when order status changes.
    
    Args:
        order: Order object
        user_email: Customer email address
        user_name: Customer name
        old_status: Previous status
        new_status: New status
    """
    try:
        # Get email configuration from app config
        smtp_server = current_app.config.get('MAIL_SERVER')
        smtp_port = current_app.config.get('MAIL_PORT')
        smtp_username = current_app.config.get('MAIL_USERNAME')
        smtp_password = current_app.config.get('MAIL_PASSWORD')
        sender_email = current_app.config.get('MAIL_DEFAULT_SENDER')
        
        if not all([smtp_server, smtp_port, smtp_username, smtp_password, sender_email]):
            logger.error("Email configuration incomplete")
            return False
        
        # Create email
        subject = f"Order #{order.order_number} Status Update - {new_status.capitalize()}"
        
        # Email body
        status_messages = {
            'pending': 'Your order has been received and is pending review.',
            'processing': 'Your order is now being processed and prepared for shipping.',
            'completed': 'Your order has been completed and shipped!',
            'cancelled': 'Your order has been cancelled.'
        }
        
        message = status_messages.get(new_status, f'Your order status has been updated to {new_status}.')
        
        # Build items list HTML
        items_html = ""
        if hasattr(order, 'items') and order.items:
            items_html = "<h3 style='margin-top: 20px; margin-bottom: 10px;'>Order Items:</h3><ul style='list-style: none; padding: 0;'>"
            for item in order.items:
                items_html += f"""
                <li style='padding: 10px 0; border-bottom: 1px solid #e5e7eb;'>
                    <strong>{item.product_name}</strong> x {item.quantity} - Rs. {(item.price_at_time * item.quantity):,.0f}
                </li>"""
            items_html += "</ul>"
        
        # Status color mapping
        status_colors = {
            'pending': '#d97706',
            'processing': '#2563eb',
            'completed': '#10b981',
            'cancelled': '#ef4444'
        }
        status_color = status_colors.get(new_status, '#6b7280')
        
        html_body = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Order Status Update</title>
        </head>
        <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4;">
            <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                <div style="background: linear-gradient(135deg, #f97316, #ec489a); padding: 30px 20px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">Swat Products</h1>
                    <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Your Trusted Shopping Partner</p>
                </div>
                <div style="padding: 30px;">
                    <h2 style="margin-top: 0; color: #1f2937;">Hello {user_name},</h2>
                    <p>{message}</p>
                    
                    <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="margin-top: 0; color: #374151;">Order Details</h3>
                        <p style="margin: 5px 0;"><strong>Order Number:</strong> {order.order_number}</p>
                        <p style="margin: 5px 0;"><strong>Order Date:</strong> {order.created_at.strftime('%B %d, %Y at %I:%M %p') if order.created_at else 'N/A'}</p>
                        <p style="margin: 5px 0;"><strong>Total Amount:</strong> Rs. {order.total_amount:,.0f}</p>
                        <p style="margin: 5px 0;"><strong>Payment Method:</strong> {order.payment_method.upper()}</p>
                        <p style="margin: 5px 0;">
                            <strong>Status:</strong> 
                            <span style="display: inline-block; padding: 4px 12px; background-color: {status_color}20; color: {status_color}; border-radius: 20px; font-weight: bold;">
                                {new_status.upper()}
                            </span>
                        </p>
                    </div>
                    
                    {items_html}
                    
                    <div style="margin: 30px 0; text-align: center;">
                        <a href="#" style="display: inline-block; background: linear-gradient(135deg, #f97316, #ec489a); color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">View Your Order</a>
                    </div>
                    
                    <p>Thank you for shopping with Swat Products!</p>
                    <p style="color: #6b7280; font-size: 14px;">For any questions, please contact us at support@swatproducts.com</p>
                </div>
                <div style="background: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
                    <p style="margin: 0; color: #9ca3af; font-size: 12px;">&copy; 2024 Swat Products. All rights reserved.</p>
                    <p style="margin: 5px 0 0 0; color: #9ca3af; font-size: 11px;">This is an automated message, please do not reply.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        # Create message
        msg = MIMEMultipart()
        msg['From'] = sender_email
        msg['To'] = user_email
        msg['Subject'] = subject
        msg.attach(MIMEText(html_body, 'html'))
        
        # Send email
        with smtplib.SMTP(smtp_server, smtp_port) as server:
            server.starttls()
            server.login(smtp_username, smtp_password)
            server.send_message(msg)
        
        logger.info(f"Order status email sent for order {order.order_number} to {user_email}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send email: {str(e)}")
        return False