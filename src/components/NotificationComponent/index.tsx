import React from 'react';
import { Carousel, Alert  } from 'antd';
import Marquee from 'react-fast-marquee';
import styles from './index.module.css';

const NotificationCarousel: React.FC = () => (
    // <Carousel
    //     autoplay
    //     effect="scrollx"
    //     arrows={true}
    //     autoplaySpeed={1500}
    // >
    //     <div className={styles.carouselItem}>
    //         <h3>通知 1</h3>
    //     </div>
    //     <div className={styles.carouselItem}>
    //         <h3>通知 2</h3>
    //     </div>
    //     <div className={styles.carouselItem}>
    //         <h3>通知 3</h3>
    //     </div>
    //     <div className={styles.carouselItem}>
    //         <h3>通知 4</h3>
    //     </div>
    // </Carousel>
    <Alert
        banner
        className={styles.customAlert}
        closable
        message={
            <Marquee pauseOnHover gradient={false}>
                欢迎使用。
            </Marquee>
        }
    />
);

export default NotificationCarousel;
