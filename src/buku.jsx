import React, { Component } from "react";

class Buku extends Component {
    render() {
        return (
            <tr>
                <td>{this.props.judul}</td>
                <td>{this.props.penulis}</td>
                 <td>{this.props.tahun}</td>
            </tr>
        );
    }
}

export default Buku;