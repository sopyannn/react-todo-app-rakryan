import React, { Component } from "react";

class transport extends Component {
    render() {
        return(
            <tr>
                <td>{this.props.nama}</td>
                <td>{this.props.tujuan}</td>
                <td>{this.props.jam}</td>
                <td>{this.props.harga}</td>
            </tr>
        );
    }
}

export default transport;